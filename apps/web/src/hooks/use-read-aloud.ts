"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** Which answer is being read right now (one at a time across the page). */
let speakingId: string | null = null;
const listeners = new Set<() => void>();
const setSpeaking = (id: string | null) => {
  speakingId = id;
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The voice language from the script the text is written in (answers can be in 12 languages). */
const SCRIPTS: [RegExp, string][] = [
  [/[ऀ-ॿ]/, "hi-IN"],
  [/[ঀ-৿]/, "bn-IN"],
  [/[਀-੿]/, "pa-IN"],
  [/[઀-૿]/, "gu-IN"],
  [/[଀-୿]/, "or-IN"],
  [/[஀-௿]/, "ta-IN"],
  [/[ఀ-౿]/, "te-IN"],
  [/[ಀ-೿]/, "kn-IN"],
  [/[ഀ-ൿ]/, "ml-IN"],
  [/[؀-ۿ]/, "ur-IN"],
];
const langOf = (text: string) => SCRIPTS.find(([re]) => re.test(text))?.[1] ?? "en";

/** Speech reads markup literally: drop table pipes, list marks and stray symbols. */
function speakable(text: string) {
  return text
    .split("\n")
    .filter((line) => !/^\s*\|?\s*:?-{2,}/.test(line))
    .map((line) =>
      line
        .replace(/^\s*[-*•]\s+/, "")
        .replace(/^\s*\d+\.\s+/, "")
        .replace(/\|/g, ", ")
        .replace(/[#_`>]/g, "")
        .trim(),
    )
    .filter(Boolean)
    .join(". ")
    .replace(/(\.\s*){2,}/g, ". ")
    .replace(/,\s*,/g, ",");
}

/** Chrome stops a single long utterance after about 15 seconds; sentences queue fine. */
function chunks(text: string, max = 220) {
  const out: string[] = [];
  let cur = "";
  for (const s of text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text]) {
    if ((cur + s).length > max && cur) {
      out.push(cur.trim());
      cur = "";
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/**
 * Read an answer out loud with the browser's own speech (nothing is sent anywhere). Starting
 * one answer stops any other; leaving the page stops it too.
 */
export function useReadAloud(id: string, text: string) {
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(typeof window !== "undefined" && "speechSynthesis" in window), []);
  const current = useSyncExternalStore(
    subscribe,
    () => speakingId,
    () => null,
  );
  const speaking = current === id;

  useEffect(
    () => () => {
      if (speakingId === id) {
        window.speechSynthesis.cancel();
        setSpeaking(null);
      }
    },
    [id],
  );

  const stop = () => {
    window.speechSynthesis.cancel();
    setSpeaking(null);
  };

  const start = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const lang = langOf(text);
    const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").startsWith(lang)) ?? null;
    const parts = chunks(speakable(text));
    if (!parts.length) return;
    setSpeaking(id);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = lang;
      if (voice) u.voice = voice;
      u.rate = 1;
      if (i === parts.length - 1) {
        u.onend = () => speakingId === id && setSpeaking(null);
      }
      u.onerror = () => speakingId === id && setSpeaking(null);
      synth.speak(u);
    });
  };

  return { supported, speaking, toggle: () => (speaking ? stop() : start()) };
}
