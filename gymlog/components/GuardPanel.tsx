"use client";
import { useState } from "react";
import type { GuardAlert, MuscleLoad } from "@/lib/guard";
import MuscleBars from "./MuscleBars";
import { cx } from "@/lib/util";

export function AlertItem({ a, onDismiss }: { a: GuardAlert; onDismiss?: () => void }) {
  return (
    <div
      className={cx(
        "flex gap-2.5 rounded-xl border px-3 py-2.5 text-sm",
        a.level === "warning" ? "border-amber-400/25 bg-amber-400/[0.08]" : "border-sky-400/20 bg-sky-400/[0.07]",
      )}
    >
      <span className={cx("mt-0.5 text-base leading-none", a.level === "warning" ? "text-amber-300" : "text-sky-300")}>
        {a.level === "warning" ? "⚠" : "ℹ"}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cx("font-medium", a.level === "warning" ? "text-amber-100" : "text-sky-100")}>{a.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{a.detail}</p>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="-mr-1 self-start px-1 text-zinc-500 hover:text-zinc-300" aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}

/**
 * Weekly guard summary: alerts first, then a collapsible muscle-volume breakdown
 * (last 7 days + what this session/routine adds).
 */
export default function GuardPanel({
  alerts,
  loads,
  title = "Weekly guard",
  defaultOpen = false,
}: {
  alerts: GuardAlert[];
  loads: MuscleLoad[];
  title?: string;
  defaultOpen?: boolean;
}) {
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [open, setOpen] = useState(defaultOpen);
  const visible = alerts.filter((a) => !dismissed.includes(a.id));
  const warnings = visible.filter((a) => a.level === "warning").length;

  return (
    <section className="card p-3.5">
      <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(!open)}>
        <span className="text-sm font-semibold">{title}</span>
        <span className="flex items-center gap-2 text-xs">
          {warnings > 0 ? (
            <span className="chip bg-amber-400/15 text-amber-300">{warnings} warning{warnings > 1 ? "s" : ""}</span>
          ) : visible.length ? (
            <span className="chip bg-sky-400/15 text-sky-300">{visible.length} tip{visible.length > 1 ? "s" : ""}</span>
          ) : (
            <span className="chip bg-accent/15 text-accent">All good</span>
          )}
          <span className="text-zinc-500">{open ? "▲" : "▼"}</span>
        </span>
      </button>
      {visible.length > 0 && (
        <div className="mt-3 space-y-2">
          {visible.map((a) => (
            <AlertItem key={a.id} a={a} onDismiss={() => setDismissed([...dismissed, a.id])} />
          ))}
        </div>
      )}
      {open && (
        <div className="mt-4">
          <p className="mb-2 text-xs text-zinc-500">
            Sets per muscle, last 7 days <span className="text-zinc-400">(solid)</span> + this session{" "}
            <span className="text-zinc-400">(faded)</span>. Shaded band = target range, line = limit. Warm-ups don&apos;t count; secondary muscles count as half.
          </p>
          <MuscleBars loads={loads} hideEmpty showAdding />
        </div>
      )}
    </section>
  );
}
