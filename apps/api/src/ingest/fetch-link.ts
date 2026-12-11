import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP } from "node:net";
import { ERROR_CODES } from "@viq/shared";
import { HttpError } from "../lib/errors";

/**
 * Fetches a web page the user asked us to save, without letting the URL reach anything inside
 * our network (SSRF). We resolve the host ourselves, refuse private and reserved addresses,
 * connect only to the address we checked (no second DNS lookup to rebind), and re-check every
 * redirect. Size and time are capped.
 */

const MAX_BYTES = 10 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 4;
const ACCEPTED = [
  "text/html",
  "application/xhtml+xml",
  "text/plain",
  "text/markdown",
  "application/pdf",
] as const;
export type LinkContentType = (typeof ACCEPTED)[number];

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const)
  blocked.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const)
  blocked.addSubnet(net, prefix, "ipv6");

export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family === 6) {
    const mapped = address.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped?.[1]) return !blocked.check(mapped[1], "ipv4");
    return !blocked.check(address, "ipv6");
  }
  return false;
}

const refuse = (message: string) => new HttpError(422, ERROR_CODES.badRequest, message);

async function checkedAddress(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw refuse("Only http and https links can be saved.");
  if (url.username || url.password)
    throw refuse("Links with a username or password can't be saved.");
  if (url.port && url.port !== "80" && url.port !== "443")
    throw refuse("Links on unusual ports can't be saved.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) throw refuse("Use the site's name rather than an IP address.");
  let addresses: { address: string; family: number }[];
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw refuse("That site couldn't be found. Check the address.");
  }
  // Every address must be public: otherwise a name could point half its records inward.
  if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address)))
    throw refuse("That address isn't on the public internet.");
  return addresses[0] as { address: string; family: number };
}

type Hop = { status: number; location?: string; contentType: string; body?: Buffer };

function requestOnce(url: URL, pinned: { address: string; family: number }, signal: AbortSignal) {
  return new Promise<Hop>((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.request(
      url,
      {
        method: "GET",
        signal,
        headers: {
          "user-agent": "ViralLensIQ/1.0 (document saver)",
          accept: "text/html,application/xhtml+xml,text/plain,text/markdown,application/pdf;q=0.9",
        },
        // Connect to the address we already checked, never a fresh lookup.
        lookup: (_host, options, cb) => {
          if (options.all) cb(null, [pinned]);
          else cb(null, pinned.address, pinned.family);
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const contentType = String(res.headers["content-type"] ?? "")
          .split(";")[0]
          ?.trim()
          .toLowerCase();
        if (status >= 300 && status < 400) {
          res.resume();
          resolve({ status, location: res.headers.location, contentType: contentType ?? "" });
          return;
        }
        const declared = Number(res.headers["content-length"] ?? 0);
        if (declared > MAX_BYTES) {
          res.destroy();
          reject(refuse("That page is larger than 10 MB."));
          return;
        }
        const parts: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            res.destroy();
            reject(refuse("That page is larger than 10 MB."));
            return;
          }
          parts.push(chunk);
        });
        res.on("end", () =>
          resolve({ status, contentType: contentType ?? "", body: Buffer.concat(parts) }),
        );
        res.on("error", reject);
      },
    );
    req.on("error", reject);
    req.end();
  });
}

export async function fetchLink(raw: string) {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = new URL(raw);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const pinned = await checkedAddress(url);
      const res = await requestOnce(url, pinned, signal);
      if (res.location) {
        url = new URL(res.location, url);
        continue;
      }
      if (res.status === 401 || res.status === 403)
        throw refuse(
          "That page needs a sign-in, so it can't be saved. Download it and upload the file instead.",
        );
      if (res.status >= 400) throw refuse(`The site answered with an error (${res.status}).`);
      const type = ACCEPTED.find((t) => t === res.contentType);
      if (!type) throw refuse("That link isn't a web page, PDF or text file.");
      if (!res.body?.length) throw refuse("That page is empty.");
      return { url: url.toString(), contentType: type, bytes: res.body };
    }
    throw refuse("That link redirects too many times.");
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (signal.aborted) throw refuse("The site took too long to answer.");
    throw refuse("That page couldn't be downloaded.");
  }
}
