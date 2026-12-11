"use client";

import {
  ArrowClockwise,
  CheckCircle,
  Circle,
  Database,
  EnvelopeSimple,
  GoogleLogo,
  HardDrives,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { type Health, healthSchema } from "@viq/shared";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { publicEnv } from "@/lib/public-env";

type State = { kind: "loading" } | { kind: "offline" } | { kind: "ready"; health: Health };

const SERVICES = [
  { key: "database", label: "Database", hint: "Neon connection strings", Icon: Database },
  { key: "ai", label: "AI", hint: "OpenAI API key", Icon: Sparkle },
  { key: "storage", label: "File storage", hint: "Cloudflare R2 keys", Icon: HardDrives },
  { key: "email", label: "Email", hint: "Resend API key", Icon: EnvelopeSimple },
  { key: "googleAuth", label: "Google sign-in", hint: "Google OAuth client", Icon: GoogleLogo },
] as const;

/**
 * Live view of the API's /health endpoint: which services have their keys in .env.
 * A development aid until the product screens replace it.
 */
export function SetupStatus() {
  const [state, setState] = useState<State>({ kind: "loading" });

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const res = await fetch(`${publicEnv.apiUrl}/health`, { cache: "no-store" });
      const health = healthSchema.parse(await res.json());
      setState({ kind: "ready", health });
    } catch {
      setState({ kind: "offline" });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section
      aria-labelledby="setup-status-title"
      className="rounded-[var(--radius-surface)] border border-line bg-surface p-6 shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="setup-status-title" className="text-base font-semibold tracking-[-0.01em]">
          Setup status
        </h2>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 py-1.5 text-sm text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink active:scale-[0.98]"
        >
          <ArrowClockwise size={16} weight="bold" aria-hidden />
          Refresh
        </button>
      </div>

      {state.kind === "loading" && (
        <ul className="mt-5 space-y-3" aria-busy="true" aria-label="Checking services">
          {SERVICES.map((s) => (
            <li
              key={s.key}
              className="h-12 animate-pulse rounded-[var(--radius-control)] bg-surface-2"
            />
          ))}
        </ul>
      )}

      {state.kind === "offline" && (
        <div className="mt-5 flex gap-3 rounded-[var(--radius-control)] bg-surface-2 p-4">
          <WarningCircle size={22} className="mt-0.5 shrink-0 text-warning" aria-hidden />
          <div>
            <p className="font-medium">The API isn't answering.</p>
            <p className="mt-1 text-ink-2">
              Run{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-sm">pnpm dev</code>{" "}
              from the project root, then refresh.
            </p>
          </div>
        </div>
      )}

      {state.kind === "ready" && (
        <ul className="mt-5 divide-y divide-line">
          {SERVICES.map(({ key, label, hint, Icon }) => {
            const value = state.health.services[key];
            const ok = value === "ok" || value === "configured";
            const broken = value === "error";
            return (
              <li key={key} className="flex items-center gap-3 py-3">
                <Icon size={20} className="shrink-0 text-ink-3" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{label}</p>
                  <p className="text-sm text-ink-3">
                    {ok
                      ? "Connected"
                      : broken
                        ? "Keys set, but it can't connect"
                        : `Add ${hint} to .env`}
                  </p>
                </div>
                {ok ? (
                  <CheckCircle
                    size={22}
                    weight="fill"
                    className="text-success"
                    aria-label="Ready"
                  />
                ) : broken ? (
                  <WarningCircle
                    size={22}
                    weight="fill"
                    className="text-danger"
                    aria-label="Error"
                  />
                ) : (
                  <Circle size={22} className={cn("text-line-strong")} aria-label="Not set up" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
