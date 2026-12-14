import { MUSCLES } from "./muscles";
import { uid } from "./util";
import type {
  Equipment,
  Exercise,
  Intensity,
  Muscle,
  MuscleLimit,
  Pattern,
  RoutineExercise,
  SetType,
  Settings,
  WorkoutExercise,
} from "./types";
import { PATTERN_LABEL, EQUIPMENT_LABEL } from "./muscles";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SET_TYPES: SetType[] = ["warmup", "working", "drop", "failure"];
const INTENSITIES: Intensity[] = ["easy", "moderate", "tough"];
const MUSCLE_IDS = new Set<string>(MUSCLES.map((m) => m.id));

const str = (v: any, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: any): number | null => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 10000 ? n : null;
};
const muscles = (v: any): Muscle[] =>
  Array.isArray(v) ? ([...new Set(v.filter((m: any) => MUSCLE_IDS.has(m)))] as Muscle[]) : [];

export function cleanWorkoutExercises(v: any): WorkoutExercise[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 60).map((e: any) => ({
    key: str(e?.key, 64) || uid(),
    exerciseId: str(e?.exerciseId, 120),
    note: str(e?.note, 1000),
    sets: (Array.isArray(e?.sets) ? e.sets : []).slice(0, 50).map((s: any) => ({
      key: str(s?.key, 64) || uid(),
      type: SET_TYPES.includes(s?.type) ? s.type : "working",
      weight: num(s?.weight),
      reps: num(s?.reps),
      intensity: INTENSITIES.includes(s?.intensity) ? s.intensity : null,
      comment: str(s?.comment, 500),
      done: !!s?.done,
    })),
  })).filter((e) => e.exerciseId);
}

export function cleanRoutineExercises(v: any): RoutineExercise[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 60).map((e: any) => ({
    key: str(e?.key, 64) || uid(),
    exerciseId: str(e?.exerciseId, 120),
    note: str(e?.note, 1000),
    sets: (Array.isArray(e?.sets) ? e.sets : []).slice(0, 50).map((s: any) => ({
      key: str(s?.key, 64) || uid(),
      type: SET_TYPES.includes(s?.type) ? s.type : "working",
      targetWeight: num(s?.targetWeight),
      targetReps: num(s?.targetReps),
    })),
  })).filter((e) => e.exerciseId);
}

export function cleanExercise(v: any): Omit<Exercise, "_id"> | string {
  const name = str(v?.name, 120).trim();
  if (!name) return "Name is required";
  const primary = muscles(v?.primary);
  if (!primary.length) return "Pick at least one primary muscle";
  const secondary = muscles(v?.secondary).filter((m) => !primary.includes(m));
  const pattern = (v?.pattern in PATTERN_LABEL ? v.pattern : "other") as Pattern;
  const equipment = (v?.equipment in EQUIPMENT_LABEL ? v.equipment : "other") as Equipment;
  return { name, primary, secondary, pattern, equipment };
}

export function cleanSettings(v: any, current: Settings): Settings {
  const limits = { ...current.limits };
  for (const m of MUSCLES) {
    const l = v?.limits?.[m.id];
    if (!l) continue;
    const min = num(l.min) ?? limits[m.id].min;
    const max = num(l.max) ?? limits[m.id].max;
    limits[m.id] = { min: Math.min(min, max), max: Math.max(min, max) } as MuscleLimit;
  }
  const f = num(v?.secondaryFactor);
  const p = num(v?.patternSessionLimit);
  return {
    _id: "settings",
    limits,
    secondaryFactor: f !== null && f <= 1 ? f : current.secondaryFactor,
    patternSessionLimit: p !== null && p >= 1 ? Math.round(p) : current.patternSessionLimit,
  };
}

export { str, num };
