"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Voice input with the browser's own speech recognition (Web Speech API), in the browser's
 * language. Nothing is recorded by us; the browser does the recognition (Chrome and Edge send
 * the audio to their speech service). Unsupported browsers simply don't get the mic button.
 */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useSpeech(onText: (finalText: string, interim: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const callback = useRef(onText);
  callback.current = onText;

  // Checked after mount so the server-rendered HTML and the first client render match.
  useEffect(() => setSupported(ctor() !== null), []);
  useEffect(() => () => rec.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = ctor();
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    r.lang = navigator.language || "en-US";
    r.continuous = true;
    r.interimResults = true;
    finalText.current = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result?.[0]?.transcript ?? "";
        if (result?.isFinal) finalText.current += text;
        else interim += text;
      }
      callback.current(finalText.current, interim);
    };
    r.onerror = (e) => {
      setError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone access is blocked. Allow it in your browser's site settings."
          : e.error === "no-speech"
            ? null
            : "Voice input stopped. Try again.",
      );
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
    };
    setError(null);
    rec.current = r;
    r.start();
    setListening(true);
  }, []);

  /** Stop and keep what was heard (the last words still arrive before `listening` turns off). */
  const stop = useCallback(() => rec.current?.stop(), []);
  /** Stop and throw away what was heard. */
  const cancel = useCallback(() => {
    rec.current?.abort();
    rec.current = null;
    setListening(false);
  }, []);

  return { supported, listening, error, start, stop, cancel, clearError: () => setError(null) };
}
