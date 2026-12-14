import { getDb } from "@/lib/db";
import { getActiveWorkout, getRoutine, getWorkout } from "@/lib/data";
import { body, fail, handle, ok } from "@/lib/api";
import { str } from "@/lib/validate";
import { uid } from "@/lib/util";
import type { Workout, WorkoutExercise } from "@/lib/types";

/**
 * Start a workout: empty, from a routine ({ routineId }) or repeating a past one ({ copyFrom }).
 * Only one workout can be in progress; if one exists it is returned instead.
 */
export function POST(req: Request) {
  return handle(async () => {
    const active = await getActiveWorkout();
    if (active) return ok({ ...active, resumed: true });

    const b = await body(req);
    let name = str(b.name, 120).trim() || "Workout";
    let routineId: string | null = null;
    let exercises: WorkoutExercise[] = [];

    if (b.routineId) {
      const r = await getRoutine(str(b.routineId, 64));
      if (!r) return fail("Routine not found", 404);
      name = r.name;
      routineId = r._id;
      exercises = r.exercises.map((e) => ({
        key: uid(),
        exerciseId: e.exerciseId,
        note: e.note,
        sets: e.sets.map((s) => ({
          key: uid(),
          type: s.type,
          weight: s.targetWeight,
          reps: s.targetReps,
          intensity: null,
          comment: "",
          done: false,
        })),
      }));
    } else if (b.copyFrom) {
      const w = await getWorkout(str(b.copyFrom, 64));
      if (!w) return fail("Workout not found", 404);
      name = w.name;
      routineId = w.routineId;
      exercises = w.exercises.map((e) => ({
        key: uid(),
        exerciseId: e.exerciseId,
        note: "",
        sets: e.sets.map((s) => ({ key: uid(), type: s.type, weight: s.weight, reps: s.reps, intensity: null, comment: "", done: false })),
      }));
    }

    const doc: Workout = {
      _id: uid(),
      name,
      routineId,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      notes: "",
      exercises,
    };
    const db = await getDb();
    await db.collection<Workout>("workouts").insertOne(doc);
    return ok(doc, 201);
  });
}
