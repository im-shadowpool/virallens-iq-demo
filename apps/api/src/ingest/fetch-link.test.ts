import { describe, expect, it } from "vitest";
import { fetchLink, isPublicAddress } from "./fetch-link";
import { htmlToMarkdown } from "./html-to-markdown";

describe("isPublicAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.20.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:10.0.0.1",
  ])("refuses %s", (ip) => {
    expect(isPublicAddress(ip)).toBe(false);
  });

  it.each(["93.184.216.34", "1.1.1.1", "2606:4700:4700::1111"])("allows %s", (ip) => {
    expect(isPublicAddress(ip)).toBe(true);
  });
});

describe("fetchLink refuses before connecting", () => {
  it.each([
    ["http://127.0.0.1/admin", /IP address/],
    ["http://localhost:4000/health", /unusual ports/],
    ["http://localhost/", /public internet/],
    ["http://user:pass@example.com/", /username or password/],
    ["ftp://example.com/file", /http and https/],
    ["http://example.com:8080/", /unusual ports/],
  ])("%s", async (url, message) => {
    await expect(fetchLink(url)).rejects.toThrow(message);
  });
});

describe("htmlToMarkdown", () => {
  it("keeps the main content as headings, paragraphs, lists and tables", () => {
    const html = `<html><head><title>Plan &amp; pricing</title><script>alert(1)</script></head>
      <body><nav>Home | About</nav><main>
        <h1>Pricing</h1><p>The <b>Pro</b> plan costs $20&nbsp;per month.</p>
        <ul><li>Unlimited documents</li><li>Priority support</li></ul>
        <table><tr><th>Plan</th><th>Price</th></tr><tr><td>Pro</td><td>$20</td></tr></table>
        <form><input name="q"></form>
      </main><footer>Copyright</footer></body></html>`;
    const { title, markdown } = htmlToMarkdown(html, "example.com");
    expect(title).toBe("Plan & pricing");
    expect(markdown).toContain("# Pricing");
    expect(markdown).toContain("The Pro plan costs $20 per month.");
    expect(markdown).toContain("- Unlimited documents");
    expect(markdown).toContain("| Plan | Price |");
    expect(markdown).toContain("| Pro | $20 |");
    expect(markdown).not.toMatch(/alert|Home \| About|Copyright/);
  });
});
