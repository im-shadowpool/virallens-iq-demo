"use client";

import type { CitationView } from "@viq/shared";
import type { ReactNode } from "react";
import { CitationChip } from "./citation-chip";

type Props = {
  text: string;
  citations: CitationView[];
  activeMarker: number | null;
  onCite: (c: CitationView) => void;
};

/** Inline: **bold** and [n] markers. Everything else is plain text (never HTML). */
function inline(text: string, p: Props, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\[\d+\])/g;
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
    } else {
      const n = Number(token.slice(1, -1));
      const c = p.citations.find((x) => x.marker === n);
      out.push(
        c ? (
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

/** A small, safe subset of markdown: paragraphs, bullet and numbered lists, bold, citations. */
export function RichText(props: Props) {
  const blocks = props.text.split(/\n{2,}/);
  return (
    <div className="space-y-3 leading-relaxed">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const bullets = lines.every((l) => /^\s*[-*•]\s+/.test(l));
        const numbered = lines.every((l) => /^\s*\d+[.)]\s+/.test(l));
        const key = `blk${bi}`;
        if (lines.length && (bullets || numbered)) {
          const Tag = numbered ? "ol" : "ul";
          return (
            <Tag
              key={key}
              className={numbered ? "list-decimal space-y-1.5 pl-6" : "list-disc space-y-1.5 pl-6"}
            >
              {lines.map((l, li) => (
                <li key={`${key}-${li}`} className="pl-1">
                  {inline(l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ""), props, `${key}-${li}`)}
                </li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={key}>
            {lines.map((l, li) => (
              <span key={`${key}-${li}`}>
                {li > 0 ? <br /> : null}
                {inline(l, props, `${key}-${li}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
