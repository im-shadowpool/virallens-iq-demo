import { type HTMLElement, type Node, NodeType, parse } from "node-html-parser";

/**
 * Turns a saved web page into Markdown that the text parser already understands: headings,
 * paragraphs, list items and pipe tables. Navigation, scripts, forms and page chrome are dropped,
 * and the main content (article or main) wins over the whole body when the page marks one.
 */

const DROP =
  "script,style,noscript,template,svg,canvas,iframe,object,embed,form,button,select,nav,footer,header,aside,[hidden],[aria-hidden=true]";
const BLOCK = new Set([
  "p",
  "div",
  "section",
  "article",
  "main",
  "blockquote",
  "pre",
  "figure",
  "figcaption",
  "dl",
  "dt",
  "dd",
  "address",
]);

const squash = (s: string) => s.replace(/\s+/g, " ").trim();
const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)));

function inline(node: Node): string {
  if (node.nodeType === NodeType.TEXT_NODE) return decode(node.rawText);
  if (node.nodeType !== NodeType.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  if (el.tagName === "BR") return " ";
  return el.childNodes.map(inline).join("");
}

function table(el: HTMLElement): string[] {
  const rows = el
    .querySelectorAll("tr")
    .map((tr) =>
      tr.querySelectorAll("th,td").map((c) => squash(inline(c)).replace(/\|/g, "/") || " "),
    )
    .filter((r) => r.some((c) => c.trim()));
  if (!rows.length) return [];
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => [...r, ...Array(width - r.length).fill(" ")];
  const [head, ...body] = rows.map(pad);
  return [
    `| ${(head ?? []).join(" | ")} |`,
    `| ${Array(width).fill("---").join(" | ")} |`,
    ...body.map((r) => `| ${r.join(" | ")} |`),
  ];
}

function walk(node: Node, out: string[]) {
  if (node.nodeType === NodeType.TEXT_NODE) {
    const t = squash(decode(node.rawText));
    if (t) out.push(t);
    return;
  }
  if (node.nodeType !== NodeType.ELEMENT_NODE) return;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const heading = /^h([1-6])$/.exec(tag);
  if (heading) {
    const t = squash(inline(el));
    if (t) out.push("", `${"#".repeat(Number(heading[1]))} ${t}`, "");
    return;
  }
  if (tag === "li") {
    const t = squash(inline(el));
    if (t) out.push(`- ${t}`);
    return;
  }
  if (tag === "table") {
    out.push("", ...table(el), "");
    return;
  }
  if (tag === "p" || tag === "blockquote" || tag === "pre" || tag === "dd" || tag === "dt") {
    const t = squash(inline(el));
    if (t) out.push("", t, "");
    return;
  }
  for (const child of el.childNodes) walk(child, out);
  if (BLOCK.has(tag) || tag === "ul" || tag === "ol") out.push("");
}

export function htmlToMarkdown(html: string, fallbackTitle: string) {
  const root = parse(html, { comment: false });
  const title =
    squash(
      root.querySelector('meta[property="og:title"]')?.getAttribute("content") ??
        root.querySelector("title")?.text ??
        "",
    ) || fallbackTitle;
  for (const el of root.querySelectorAll(DROP)) el.remove();
  const body =
    root.querySelector("article") ??
    root.querySelector("main") ??
    root.querySelector("body") ??
    root;
  const lines: string[] = [];
  walk(body, lines);
  const markdown = lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { title: decode(title).slice(0, 200), markdown };
}
