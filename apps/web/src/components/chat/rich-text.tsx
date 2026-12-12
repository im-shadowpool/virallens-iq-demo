"use client";

import type { CitationView, WebResearch } from "@viq/shared";
import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CitationChip } from "./citation-chip";

type Props = {
  text: string;
  citations: CitationView[];
  activeMarker: number | null;
  onCite: (c: CitationView) => void;
  /** Research text: [w1], [w2] become links to these sources. */
  webSources?: WebResearch["sources"];
  /** Still being written: markers aren't checked yet, so they show as plain numbers. */
  draft?: boolean;
};

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** A web source marker: opens the page in a new tab; hover shows which site. */
function WebChip({ n, source }: { n: number; source: WebResearch["sources"][number] }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={`Web source ${n}: ${source.title}`}
          className="mx-0.5 inline-flex h-[1.3rem] -translate-y-0.5 items-center justify-center rounded-full bg-muted px-1.5 align-middle text-sm leading-none font-medium text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
        >
          {host(source.url)}
        </a>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{source.title}</TooltipContent>
    </Tooltip>
  );
}

/** Inline: **bold**, [n] citations and [wN] web sources. Everything else is plain text (never HTML). */
function inline(text: string, p: Props, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\[w?\d+\])/g;
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const token = m[0];
    if (token.startsWith("**")) {
      out.push(
        <strong key={`${key}-b${i}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("[w")) {
      const n = Number(token.slice(2, -1));
      const source = p.webSources?.[n - 1];
      out.push(source ? <WebChip key={`${key}-w${i}`} n={n} source={source} /> : null);
    } else {
      const n = Number(token.slice(1, -1));
      const c = p.citations.find((x) => x.marker === n);
      out.push(
        p.draft ? (
          <span
            key={`${key}-d${i}`}
            className="mx-0.5 inline-flex h-[1.3rem] min-w-[1.3rem] -translate-y-0.5 items-center justify-center rounded-full bg-muted px-1.5 align-middle text-sm leading-none font-medium text-subtle-foreground tabular-nums"
          >
            {n}
          </span>
        ) : c ? (
          <CitationChip
            key={`${key}-c${i}`}
            citation={c}
            active={p.activeMarker === n}
            onSelect={() => p.onCite(c)}
          />
        ) : null,
      );
    }
    last = at + token.length;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const isTableLine = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isRule = (l: string) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l);
const cells = (l: string) =>
  l
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

function Table({ lines, p, k }: { lines: string[]; p: Props; k: string }) {
  const rows = lines.filter((l) => !isRule(l)).map(cells);
  const hasHeader = lines.length > 1 && isRule(lines[1] ?? "");
  const head = hasHeader ? rows[0] : undefined;
  const body = hasHeader ? rows.slice(1) : rows;
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => [...r, ...Array(Math.max(0, width - r.length)).fill("")];
  return (
    // A wide table scrolls sideways; keyboard users need to be able to focus it to scroll.
    // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable region must be focusable
    <section className="overflow-x-auto rounded-xl border" aria-label="Table" tabIndex={0}>
      <table className="w-full border-collapse text-left">
        {head ? (
          <thead className="bg-muted/60">
            <tr>
              {pad(head).map((c, ci) => (
                <th
                  key={ci}
                  scope="col"
                  className="border-b px-3 py-2 font-semibold whitespace-nowrap"
                >
                  {inline(c, p, `${k}-h${ci}`)}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {body.map((r, ri) => (
            <tr key={ri} className="border-b last:border-b-0 even:bg-muted/25">
              {pad(r).map((c, ci) => (
                <td key={ci} className="px-3 py-2 align-top tabular-nums">
                  {inline(c, p, `${k}-${ri}-${ci}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const BULLET = /^\s*[-*•]\s+/;
const NUMBERED = /^\s*\d+[.)]\s+/;
const kindOf = (l: string) => (BULLET.test(l) ? "ul" : NUMBERED.test(l) ? "ol" : "p");

/** A block of lines: a lead-in sentence followed by list items becomes a paragraph and a list. */
function Lines({ lines, p, k }: { lines: string[]; p: Props; k: string }) {
  const runs: { kind: "ul" | "ol" | "p"; lines: string[] }[] = [];
  for (const l of lines) {
    const kind = kindOf(l);
    const last = runs.at(-1);
    if (last && last.kind === kind) last.lines.push(l);
    else runs.push({ kind, lines: [l] });
  }
  if (runs.length > 1)
    return (
      <>
        {runs.map((r, ri) => (
          <Run key={ri} lines={r.lines} p={p} k={`${k}-r${ri}`} />
        ))}
      </>
    );
  return <Run lines={lines} p={p} k={k} />;
}

function Run({ lines, p, k }: { lines: string[]; p: Props; k: string }) {
  const bullets = lines.every((l) => BULLET.test(l));
  const numbered = lines.every((l) => NUMBERED.test(l));
  if (bullets || numbered) {
    const Tag = numbered ? "ol" : "ul";
    return (
      <Tag className={numbered ? "list-decimal space-y-1.5 pl-6" : "list-disc space-y-1.5 pl-6"}>
        {lines.map((l, li) => (
          <li key={li} className="pl-1">
            {inline(l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ""), p, `${k}-${li}`)}
          </li>
        ))}
      </Tag>
    );
  }
  return (
    <p>
      {lines.map((l, li) => (
        <span key={li}>
          {li > 0 ? <br /> : null}
          {inline(l, p, `${k}-${li}`)}
        </span>
      ))}
    </p>
  );
}

/**
 * A small, safe subset of Markdown: paragraphs, bullet and numbered lists, pipe tables, bold,
 * citations. A table may follow a sentence on the next line; runs of table lines are split out.
 */
export function RichText(props: Props) {
  let text = props.text;
  // While writing, a table row that isn't finished yet would flash up as plain text: hold it back.
  if (props.draft) text = text.replace(/\n\s*\|[^\n]*$/, "");
  const parts: { table: boolean; lines: string[] }[] = [];
  for (const block of text.split(/\n{2,}/)) {
    for (const line of block.split("\n")) {
      if (!line.trim()) continue;
      const table = isTableLine(line);
      const last = parts.at(-1);
      if (last && last.table === table) last.lines.push(line);
      else parts.push({ table, lines: [line] });
    }
    // A blank line always ends a non-table run (separate paragraphs).
    parts.push({ table: false, lines: [] });
  }
  return (
    <div dir="auto" className="space-y-4 leading-relaxed">
      {parts
        .filter((part) => part.lines.length)
        .map((part, i) =>
          part.table ? (
            <Table key={i} lines={part.lines} p={props} k={`t${i}`} />
          ) : (
            <Lines key={i} lines={part.lines} p={props} k={`l${i}`} />
          ),
        )}
    </div>
  );
}
