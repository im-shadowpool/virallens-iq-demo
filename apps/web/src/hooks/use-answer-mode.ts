"use client";

import type { AnswerMode } from "@viq/shared";
import { useEffect, useState } from "react";

const MODE_KEY = "viq:answer-mode";
const EVENT = "viq:answer-mode";

/** Documents or research, remembered in this browser and kept in step across the app. */
export function useAnswerMode() {
  const [mode, setMode] = useState<AnswerMode>("documents");
  useEffect(() => {
    const read = () =>
      setMode(localStorage.getItem(MODE_KEY) === "research" ? "research" : "documents");
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return [
    mode,
    (m: AnswerMode) => {
      localStorage.setItem(MODE_KEY, m);
      setMode(m);
      window.dispatchEvent(new Event(EVENT));
    },
  ] as const;
}
