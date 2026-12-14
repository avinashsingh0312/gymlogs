import { countsForVolume } from "./muscles";
import type { PreviousPerformance, Workout, WorkoutSet } from "./types";

/** Epley estimated one-rep max. */
export function e1rm(weight: number, reps: number) {
  if (!weight || !reps) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

const valid = (s: WorkoutSet) => s.done && countsForVolume(s.type) && (s.reps ?? 0) > 0;

export function setVolume(s: WorkoutSet) {
  return (s.weight ?? 0) * (s.reps ?? 0);
}

export function workoutVolume(w: Workout) {
  let v = 0;
  for (const e of w.exercises) for (const s of e.sets) if (valid(s)) v += setVolume(s);
  return Math.round(v);
}

export function workoutSetCount(w: Workout) {
  let n = 0;
  for (const e of w.exercises) for (const s of e.sets) if (valid(s)) n++;
  return n;
}

export interface SessionPoint {
  workoutId: string;
  date: string;
  workoutName: string;
  note: string;
  bestE1rm: number;
  maxWeight: number;
  maxReps: number;
  volume: number;
  sets: WorkoutSet[];
}

export function exerciseSessions(workouts: Workout[], exerciseId: string): SessionPoint[] {
  const out: SessionPoint[] = [];
  for (const w of workouts) {
    const entries = w.exercises.filter((e) => e.exerciseId === exerciseId);
    if (!entries.length) continue;
    const sets = entries.flatMap((e) => e.sets).filter((s) => s.done);
    const work = sets.filter(valid);
    if (!sets.length) continue;
    out.push({
      workoutId: w._id,
      date: w.startedAt,
      workoutName: w.name,
      note: entries.map((e) => e.note).filter(Boolean).join(" · "),
      bestE1rm: Math.max(0, ...work.map((s) => e1rm(s.weight ?? 0, s.reps ?? 0))),
      maxWeight: Math.max(0, ...work.map((s) => s.weight ?? 0)),
      maxReps: Math.max(0, ...work.map((s) => s.reps ?? 0)),
      volume: Math.round(work.reduce((a, s) => a + setVolume(s), 0)),
      sets,
    });
  }
  return out;
}

/**
 * Small coaching hint from last time's intensity ratings.
 * All working sets easy -> go up; most tough -> hold.
 */
export function suggestion(prev: PreviousPerformance | undefined): string | null {
  if (!prev) return null;
  const work = prev.sets.filter((s) => s.done && countsForVolume(s.type) && s.intensity);
  if (!work.length) return null;
  const easy = work.filter((s) => s.intensity === "easy").length;
  const tough = work.filter((s) => s.intensity === "tough").length;
  const top = Math.max(...work.map((s) => s.weight ?? 0));
  if (easy === work.length) return top > 0 ? `All sets felt easy last time – try ${top + 2.5} kg` : "All sets felt easy last time – add reps";
  if (tough === work.length) return "All sets were tough last time – repeat the same weight and beat the reps";
  if (tough > work.length / 2) return "Mostly tough last time – keep the weight, focus on clean reps";
  return null;
}
