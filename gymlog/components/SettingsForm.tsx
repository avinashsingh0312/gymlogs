"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEFAULT_SETTINGS, MUSCLES } from "@/lib/muscles";
import type { Settings } from "@/lib/types";
import { cx } from "@/lib/util";
import ConfirmButton from "./ConfirmButton";
import NumInput from "./NumInput";

export default function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState("");

  async function save(body: unknown) {
    setMsg("Saving…");
    const res = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) return setMsg(data.error ?? "Could not save");
    setS(data);
    setMsg("Saved ✓");
    router.refresh();
  }

  const setLimit = (m: string, k: "min" | "max", v: number | null) =>
    setS({ ...s, limits: { ...s.limits, [m]: { ...s.limits[m as keyof Settings["limits"]], [k]: v ?? 0 } } });

  return (
    <div className="space-y-6">
      <section className="card p-4">
        <h2 className="font-semibold">Weekly set limits</h2>
        <p className="mb-3 mt-0.5 text-xs text-zinc-500">
          Working sets per muscle over any rolling 7 days. You get a warning when a workout or routine would push a muscle above its max. Defaults follow the common 10–20 sets/week guideline.
        </p>
        <div className="grid grid-cols-[1fr_64px_64px] gap-x-2 gap-y-1.5 text-sm">
          <span className="text-[10px] uppercase tracking-wide text-zinc-500">Muscle</span>
          <span className="text-center text-[10px] uppercase tracking-wide text-zinc-500">Min</span>
          <span className="text-center text-[10px] uppercase tracking-wide text-zinc-500">Max</span>
          {MUSCLES.map((m) => {
            const changed =
              s.limits[m.id].min !== DEFAULT_SETTINGS.limits[m.id].min || s.limits[m.id].max !== DEFAULT_SETTINGS.limits[m.id].max;
            return (
              <div key={m.id} className="contents">
                <span className={cx("self-center", changed ? "text-accent" : "text-zinc-300")}>{m.label}</span>
                <NumInput decimal={false} value={s.limits[m.id].min} onChange={(v) => setLimit(m.id, "min", v)} ariaLabel={`${m.label} min`} />
                <NumInput decimal={false} value={s.limits[m.id].max} onChange={(v) => setLimit(m.id, "max", v)} ariaLabel={`${m.label} max`} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="card space-y-4 p-4">
        <div>
          <h2 className="font-semibold">Secondary muscles count as</h2>
          <div className="mt-2 flex gap-1">
            {[0, 0.5, 1].map((f) => (
              <button
                key={f}
                onClick={() => setS({ ...s, secondaryFactor: f })}
                className={cx("flex-1 rounded-lg border py-2 text-sm", s.secondaryFactor === f ? "border-accent bg-accent/10 text-accent" : "border-white/10 text-zinc-400")}
              >
                {f === 0 ? "Ignore" : f === 0.5 ? "½ set" : "1 set"}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-zinc-500">e.g. bench press = 1 set for chest, ½ set for triceps and front delts.</p>
        </div>
        <div>
          <h2 className="font-semibold">Same movement per 7 days</h2>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                onClick={() => setS({ ...s, patternSessionLimit: n })}
                className={cx("flex-1 rounded-lg border py-2 text-sm", s.patternSessionLimit === n ? "border-accent bg-accent/10 text-accent" : "border-white/10 text-zinc-400")}
              >
                {n} session{n > 1 ? "s" : ""}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Warns when you&apos;d train the same movement (e.g. flat press, any variation) more often than this in 7 days.
          </p>
        </div>
      </section>

      <div className="flex gap-2">
        <ConfirmButton className="btn-ghost flex-1" confirmText="Reset all?" onConfirm={() => save({ reset: true })}>
          Reset defaults
        </ConfirmButton>
        <button className="btn-primary flex-1" onClick={() => save(s)}>
          Save
        </button>
      </div>
      {msg && <p className="text-center text-sm text-zinc-400">{msg}</p>}

      <section className="card space-y-2 p-4">
        <h2 className="font-semibold">Data</h2>
        <a href="/api/export" className="btn-ghost w-full">
          ⬇ Download backup (JSON)
        </a>
        <button
          className="btn-ghost w-full"
          onClick={async () => {
            await fetch("/api/logout", { method: "POST" });
            router.push("/login");
          }}
        >
          Log out
        </button>
      </section>
    </div>
  );
}
