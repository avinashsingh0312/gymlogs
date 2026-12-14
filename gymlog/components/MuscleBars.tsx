import type { MuscleLoad } from "@/lib/guard";
import { cx } from "@/lib/util";

const COLORS: Record<MuscleLoad["status"], string> = {
  none: "bg-zinc-600",
  low: "bg-sky-400",
  ok: "bg-accent",
  near: "bg-amber-400",
  over: "bg-rose-500",
};

/**
 * One bar per muscle. The shaded band is your min–max target range.
 * Solid = sets already done in the last 7 days, lighter = sets this session/routine adds.
 */
export default function MuscleBars({ loads, hideEmpty = false, showAdding = false }: { loads: MuscleLoad[]; hideEmpty?: boolean; showAdding?: boolean }) {
  const list = hideEmpty ? loads.filter((l) => l.total > 0) : loads;
  if (!list.length) return <p className="text-sm text-zinc-500">No sets yet.</p>;
  return (
    <div className="space-y-2">
      {list.map((l) => {
        const scale = Math.max(l.max * 1.25, l.total, 1);
        const pct = (n: number) => `${Math.min(100, (n / scale) * 100)}%`;
        return (
          <div key={l.muscle} className="grid grid-cols-[88px_1fr_64px] items-center gap-2 text-xs">
            <span className="truncate text-zinc-300">{l.label}</span>
            <div className="relative h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="absolute inset-y-0 bg-white/[0.08]" style={{ left: pct(l.min), width: `calc(${pct(l.max)} - ${pct(l.min)})` }} />
              <div className={cx("absolute inset-y-0 left-0 rounded-full", COLORS[l.status])} style={{ width: pct(l.past) }} />
              {showAdding && l.adding > 0 && (
                <div
                  className={cx("absolute inset-y-0 rounded-r-full opacity-50", COLORS[l.status])}
                  style={{ left: pct(l.past), width: pct(l.adding) }}
                />
              )}
              <div className="absolute inset-y-0 w-px bg-white/40" style={{ left: pct(l.max) }} />
            </div>
            <span className={cx("text-right tabular-nums", l.status === "over" ? "text-rose-400" : "text-zinc-400")}>
              {l.total}
              <span className="text-zinc-600">/{l.max}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
