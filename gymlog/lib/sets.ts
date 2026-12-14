import type { Intensity, SetType } from "./types";

type S = { type: SetType };

const group = (t: SetType) => (t === "warmup" ? "w" : "x");

/** Label shown in the set column: W / D / F, or 1, 2, 3… for working sets. */
export function setLabel(sets: S[], i: number) {
  const t = sets[i].type;
  if (t === "warmup") return "W";
  if (t === "drop") return "D";
  if (t === "failure") return "F";
  return String(sets.slice(0, i + 1).filter((s) => s.type === "working").length);
}

/** Match a set to the same position last time (warm-ups to warm-ups, the rest to the rest). */
export function matchPrevious<T extends S>(prevSets: T[] | undefined, sets: S[], i: number): T | undefined {
  if (!prevSets?.length) return undefined;
  const g = group(sets[i].type);
  const k = sets.slice(0, i).filter((s) => group(s.type) === g).length;
  return prevSets.filter((s) => group(s.type) === g)[k];
}

export const NEXT_TYPE: Record<SetType, SetType> = { working: "warmup", warmup: "drop", drop: "failure", failure: "working" };

export const INTENSITY_STYLE: Record<Intensity, { on: string; dot: string }> = {
  easy: { on: "bg-emerald-400/20 text-emerald-300 border-emerald-400/50", dot: "bg-emerald-400" },
  moderate: { on: "bg-amber-400/20 text-amber-300 border-amber-400/50", dot: "bg-amber-400" },
  tough: { on: "bg-rose-500/20 text-rose-300 border-rose-500/50", dot: "bg-rose-500" },
};
