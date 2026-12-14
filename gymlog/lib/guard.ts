/**
 * Weekly guard: counts sets per muscle over a rolling 7-day window and flags
 * redundant exercises / too much volume. Pure functions, no database access,
 * so the same code runs on the server (dashboard) and in the browser (live
 * while logging a workout or editing a routine).
 */
import { MUSCLES, MUSCLE_LABEL, PATTERN_LABEL, countsForVolume } from "./muscles";
import type { Exercise, Muscle, Pattern, SetType, Settings } from "./types";

export interface SessionLike {
  _id?: string;
  name: string;
  startedAt?: string;
  exercises: { exerciseId: string; sets: { type: SetType; done?: boolean }[] }[];
}

export type LoadStatus = "none" | "low" | "ok" | "near" | "over";

export interface MuscleLoad {
  muscle: Muscle;
  label: string;
  past: number; // sets already done in the last 7 days
  adding: number; // sets this session/routine adds
  total: number;
  min: number;
  max: number;
  status: LoadStatus;
}

export type AlertKind = "volume" | "duplicate" | "same_pattern" | "pattern_frequency" | "low_volume";

export interface GuardAlert {
  id: string;
  level: "warning" | "info";
  kind: AlertKind;
  title: string;
  detail: string;
  exerciseIds: string[];
  muscle?: Muscle;
}

export const WINDOW_DAYS = 7;

export function windowStart(now = new Date()) {
  return new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

const round = (n: number) => Math.round(n * 10) / 10;

function emptyCounts(): Record<Muscle, number> {
  return Object.fromEntries(MUSCLES.map((m) => [m.id, 0])) as Record<Muscle, number>;
}

/** Sets per muscle for one session. Warm-ups never count. */
export function countSession(
  session: SessionLike,
  exMap: Map<string, Exercise>,
  secondaryFactor: number,
  onlyDone: boolean,
): Record<Muscle, number> {
  const counts = emptyCounts();
  for (const we of session.exercises) {
    const ex = exMap.get(we.exerciseId);
    if (!ex) continue;
    const n = we.sets.filter((s) => countsForVolume(s.type) && (!onlyDone || s.done)).length;
    if (!n) continue;
    for (const m of ex.primary) counts[m] += n;
    for (const m of ex.secondary) if (!ex.primary.includes(m)) counts[m] += n * secondaryFactor;
  }
  return counts;
}

function statusFor(total: number, min: number, max: number): LoadStatus {
  if (total === 0 && min === 0) return "none";
  if (total > max) return "over";
  if (total < min) return "low";
  if (total >= max * 0.85) return "near";
  return "ok";
}

function buildLoads(past: Record<Muscle, number>, adding: Record<Muscle, number>, settings: Settings): MuscleLoad[] {
  return MUSCLES.map(({ id, label }) => {
    const lim = settings.limits[id];
    const total = round(past[id] + adding[id]);
    return {
      muscle: id,
      label,
      past: round(past[id]),
      adding: round(adding[id]),
      total,
      min: lim.min,
      max: lim.max,
      status: statusFor(total, lim.min, lim.max),
    };
  });
}

/** Patterns that count as "working" in a session (has at least one non-warm-up set). */
function sessionPatterns(session: SessionLike, exMap: Map<string, Exercise>, onlyDone: boolean) {
  const byPattern = new Map<Pattern, string[]>();
  for (const we of session.exercises) {
    const ex = exMap.get(we.exerciseId);
    if (!ex || ex.pattern === "other") continue;
    const hasWork = we.sets.some((s) => countsForVolume(s.type) && (!onlyDone || s.done));
    if (!hasWork) continue;
    const list = byPattern.get(ex.pattern) ?? [];
    if (!list.includes(ex._id)) list.push(ex._id);
    byPattern.set(ex.pattern, list);
  }
  return byPattern;
}

function alternativesFor(ex: Exercise, used: Set<Pattern>, exMap: Map<string, Exercise>) {
  const main = ex.primary[0];
  const alts = new Set<Pattern>();
  for (const other of exMap.values()) {
    if (other.primary[0] === main && other.pattern !== "other" && !used.has(other.pattern)) alts.add(other.pattern);
  }
  return [...alts].slice(0, 3).map((p) => PATTERN_LABEL[p]);
}

const dayName = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";

/**
 * Analyse a session (the workout being logged, or a routine you're about to do)
 * against everything done in the last 7 days.
 *
 * - history: finished workouts from the last 7 days (only completed sets count)
 * - candidate: counts all its non-warm-up sets, done or still planned, so you're
 *   warned *before* doing the extra sets.
 */
export function analyzeSession(opts: {
  candidate: SessionLike;
  history: SessionLike[];
  exMap: Map<string, Exercise>;
  settings: Settings;
}): { loads: MuscleLoad[]; alerts: GuardAlert[] } {
  const { candidate, exMap, settings } = opts;
  const history = opts.history.filter((h) => !candidate._id || h._id !== candidate._id);
  const f = settings.secondaryFactor;

  const past = emptyCounts();
  for (const h of history) {
    const c = countSession(h, exMap, f, true);
    for (const m of MUSCLES) past[m.id] += c[m.id];
  }
  const adding = countSession(candidate, exMap, f, false);
  const loads = buildLoads(past, adding, settings);
  const alerts: GuardAlert[] = [];

  // 1. Too much weekly volume for a muscle this session touches
  for (const l of loads) {
    if (l.adding > 0 && l.total > l.max) {
      alerts.push({
        id: `volume-${l.muscle}`,
        level: "warning",
        kind: "volume",
        muscle: l.muscle,
        exerciseIds: candidate.exercises
          .filter((e) => {
            const ex = exMap.get(e.exerciseId);
            return ex && (ex.primary.includes(l.muscle) || ex.secondary.includes(l.muscle));
          })
          .map((e) => e.exerciseId),
        title: `${l.label}: ${l.total} sets in 7 days (limit ${l.max})`,
        detail:
          l.past > 0
            ? `You've already done ${l.past} sets in the last 7 days and this session adds ${l.adding}. Consider dropping ${Math.ceil(l.total - l.max)} set(s) for ${l.label.toLowerCase()}.`
            : `This session alone adds ${l.adding} sets. Consider dropping ${Math.ceil(l.total - l.max)} set(s).`,
      });
    }
  }

  // 2. Same exercise added twice
  const seen = new Map<string, number>();
  for (const we of candidate.exercises) seen.set(we.exerciseId, (seen.get(we.exerciseId) ?? 0) + 1);
  for (const [id, n] of seen) {
    if (n > 1) {
      const ex = exMap.get(id);
      alerts.push({
        id: `dup-${id}`,
        level: "warning",
        kind: "duplicate",
        exerciseIds: [id],
        title: `${ex?.name ?? "Exercise"} is in this session ${n} times`,
        detail: "Merge them into one exercise with more sets, or remove the duplicate.",
      });
    }
  }

  // 3. Two different exercises doing the same movement in one session
  const candPatterns = sessionPatterns(candidate, exMap, false);
  const usedPatterns = new Set(candPatterns.keys());
  for (const [pattern, ids] of candPatterns) {
    if (ids.length < 2) continue;
    const names = ids.map((i) => exMap.get(i)?.name ?? i);
    const alts = alternativesFor(exMap.get(ids[0])!, usedPatterns, exMap);
    alerts.push({
      id: `pattern-${pattern}`,
      level: "info",
      kind: "same_pattern",
      exerciseIds: ids,
      title: `Redundant: ${names.join(" + ")}`,
      detail: `All of these are "${PATTERN_LABEL[pattern]}" movements for the same muscles.${
        alts.length ? ` For more variety, swap one for: ${alts.join(", ")}.` : ""
      }`,
    });
  }

  // 4. Same movement pattern trained too many times in the last 7 days
  for (const [pattern, ids] of candPatterns) {
    const hits: { name: string; date?: string; exNames: string[] }[] = [];
    for (const h of history) {
      const hp = sessionPatterns(h, exMap, true).get(pattern);
      if (hp) hits.push({ name: h.name, date: h.startedAt, exNames: hp.map((i) => exMap.get(i)?.name ?? i) });
    }
    if (hits.length >= settings.patternSessionLimit) {
      alerts.push({
        id: `freq-${pattern}`,
        level: "warning",
        kind: "pattern_frequency",
        exerciseIds: ids,
        title: `${PATTERN_LABEL[pattern]}: this would be session #${hits.length + 1} in 7 days`,
        detail: `Already done: ${hits.map((h) => `${dayName(h.date)} – ${h.exNames.join(", ")}`).join("; ")}.`,
      });
    }
  }

  alerts.sort((a, b) => (a.level === b.level ? 0 : a.level === "warning" ? -1 : 1));
  return { loads, alerts };
}

/** Plain 7-day totals for the dashboard. */
export function weeklyLoads(history: SessionLike[], exMap: Map<string, Exercise>, settings: Settings) {
  const past = emptyCounts();
  for (const h of history) {
    const c = countSession(h, exMap, settings.secondaryFactor, true);
    for (const m of MUSCLES) past[m.id] += c[m.id];
  }
  return buildLoads(past, emptyCounts(), settings);
}

/** Check a whole weekly plan: every routine × how many times per week you run it. */
export function analyzePlan(
  routines: (SessionLike & { timesPerWeek: number })[],
  exMap: Map<string, Exercise>,
  settings: Settings,
): { loads: MuscleLoad[]; alerts: GuardAlert[] } {
  const planned = emptyCounts();
  const patternSessions = new Map<Pattern, { count: number; routines: string[] }>();
  for (const r of routines) {
    const times = Math.max(0, r.timesPerWeek || 0);
    if (!times) continue;
    const c = countSession(r, exMap, settings.secondaryFactor, false);
    for (const m of MUSCLES) planned[m.id] += c[m.id] * times;
    for (const [p] of sessionPatterns(r, exMap, false)) {
      const cur = patternSessions.get(p) ?? { count: 0, routines: [] };
      cur.count += times;
      cur.routines.push(times > 1 ? `${r.name} ×${times}` : r.name);
      patternSessions.set(p, cur);
    }
  }
  const loads = buildLoads(emptyCounts(), planned, settings);
  const alerts: GuardAlert[] = [];
  for (const l of loads) {
    if (l.total > l.max)
      alerts.push({
        id: `plan-over-${l.muscle}`,
        level: "warning",
        kind: "volume",
        muscle: l.muscle,
        exerciseIds: [],
        title: `${l.label}: ${l.total} planned sets/week (limit ${l.max})`,
        detail: `Your plan goes ${round(l.total - l.max)} set(s) over the weekly limit.`,
      });
    else if (l.total < l.min)
      alerts.push({
        id: `plan-low-${l.muscle}`,
        level: "info",
        kind: "low_volume",
        muscle: l.muscle,
        exerciseIds: [],
        title: `${l.label}: only ${l.total} planned sets/week (target ${l.min}+)`,
        detail: `Add ${Math.ceil(l.min - l.total)} set(s) somewhere in your week if you want to grow ${MUSCLE_LABEL[l.muscle].toLowerCase()}.`,
      });
  }
  for (const [p, v] of patternSessions) {
    if (v.count > settings.patternSessionLimit)
      alerts.push({
        id: `plan-freq-${p}`,
        level: "warning",
        kind: "pattern_frequency",
        exerciseIds: [],
        title: `${PATTERN_LABEL[p]} ${v.count}× per week`,
        detail: `Planned in: ${v.routines.join(", ")}. Limit is ${settings.patternSessionLimit} sessions per 7 days.`,
      });
  }
  alerts.sort((a, b) => (a.level === b.level ? 0 : a.level === "warning" ? -1 : 1));
  return { loads, alerts };
}
