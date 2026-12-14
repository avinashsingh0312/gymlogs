import "server-only";
import { getDb } from "./db";
import { EXERCISE_LIBRARY } from "./exercise-library";
import { DEFAULT_SETTINGS } from "./muscles";
import { windowStart } from "./guard";
import type { Exercise, PreviousPerformance, Routine, Settings, Workout } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const strip = <T>(doc: any): T => JSON.parse(JSON.stringify(doc)) as T;

let seeded = false;

/** Inserts any built-in exercises that aren't in the database yet (never overwrites your edits). */
async function ensureSeed() {
  if (seeded) return;
  const db = await getDb();
  await db.collection<Exercise>("exercises").bulkWrite(
    EXERCISE_LIBRARY.map((ex) => ({
      updateOne: { filter: { _id: ex._id }, update: { $setOnInsert: ex }, upsert: true },
    })),
    { ordered: false },
  );
  await db.collection("workouts").createIndex({ finishedAt: 1, startedAt: -1 });
  await db.collection("workouts").createIndex({ "exercises.exerciseId": 1, startedAt: -1 });
  seeded = true;
}

export async function getExercises(): Promise<Exercise[]> {
  await ensureSeed();
  const db = await getDb();
  const list = await db.collection<Exercise>("exercises").find().sort({ name: 1 }).toArray();
  return strip(list);
}

export async function getExercise(id: string): Promise<Exercise | null> {
  await ensureSeed();
  const db = await getDb();
  return strip(await db.collection<Exercise>("exercises").findOne({ _id: id }));
}

export async function getSettings(): Promise<Settings> {
  const db = await getDb();
  const doc = await db.collection<Settings>("settings").findOne({ _id: "settings" });
  if (!doc) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...strip<Settings>(doc),
    limits: { ...DEFAULT_SETTINGS.limits, ...(doc.limits ?? {}) },
  };
}

export async function getRoutines(): Promise<Routine[]> {
  const db = await getDb();
  return strip(await db.collection<Routine>("routines").find().sort({ name: 1 }).toArray());
}

export async function getRoutine(id: string): Promise<Routine | null> {
  const db = await getDb();
  return strip(await db.collection<Routine>("routines").findOne({ _id: id }));
}

export async function getWorkout(id: string): Promise<Workout | null> {
  const db = await getDb();
  return strip(await db.collection<Workout>("workouts").findOne({ _id: id }));
}

export async function getActiveWorkout(): Promise<Workout | null> {
  const db = await getDb();
  return strip(await db.collection<Workout>("workouts").findOne({ finishedAt: null }, { sort: { startedAt: -1 } }));
}

/** Finished workouts from the rolling 7-day window. */
export async function getRecentWorkouts(now = new Date()): Promise<Workout[]> {
  const db = await getDb();
  return strip(
    await db
      .collection<Workout>("workouts")
      .find({ finishedAt: { $ne: null }, startedAt: { $gte: windowStart(now).toISOString() } })
      .sort({ startedAt: 1 })
      .toArray(),
  );
}

export async function listWorkouts(limit = 30, skip = 0): Promise<Workout[]> {
  const db = await getDb();
  return strip(
    await db
      .collection<Workout>("workouts")
      .find({ finishedAt: { $ne: null } })
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
  );
}

export async function countWorkouts(): Promise<number> {
  const db = await getDb();
  return db.collection("workouts").countDocuments({ finishedAt: { $ne: null } });
}

/** All finished workouts containing an exercise, oldest first. */
export async function getExerciseWorkouts(exerciseId: string): Promise<Workout[]> {
  const db = await getDb();
  return strip(
    await db
      .collection<Workout>("workouts")
      .find({ finishedAt: { $ne: null }, "exercises.exerciseId": exerciseId })
      .sort({ startedAt: 1 })
      .toArray(),
  );
}

/** The most recent finished session of each exercise: sets, intensity and comments. */
export async function getPrevious(exerciseIds: string[], excludeWorkoutId?: string): Promise<Record<string, PreviousPerformance>> {
  const out: Record<string, PreviousPerformance> = {};
  const wanted = new Set(exerciseIds);
  if (!wanted.size) return out;
  const db = await getDb();
  const cursor = db
    .collection<Workout>("workouts")
    .find({
      finishedAt: { $ne: null },
      "exercises.exerciseId": { $in: [...wanted] },
      ...(excludeWorkoutId ? { _id: { $ne: excludeWorkoutId } } : {}),
    })
    .sort({ startedAt: -1 })
    .limit(200);
  for await (const w of cursor) {
    for (const we of w.exercises) {
      if (!wanted.has(we.exerciseId) || out[we.exerciseId]) continue;
      const sets = we.sets.filter((s) => s.done);
      if (!sets.length) continue;
      out[we.exerciseId] = strip({
        workoutId: w._id,
        workoutName: w.name,
        date: w.startedAt,
        note: we.note ?? "",
        sets,
      });
    }
    if (Object.keys(out).length === wanted.size) break;
  }
  return out;
}
