import { getDb } from "@/lib/db";
import { getWorkout } from "@/lib/data";
import { body, fail, handle, ok } from "@/lib/api";
import { cleanWorkoutExercises, str } from "@/lib/validate";
import type { Workout } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const w = await getWorkout((await params).id);
    return w ? ok(w) : fail("Not found", 404);
  });
}

/** Autosave while logging. Send { finish: true } to finish: unticked sets and empty exercises are dropped. */
export function PUT(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const b = await body(req);
    const existing = await getWorkout(id);
    if (!existing) return fail("Not found", 404);

    let exercises = cleanWorkoutExercises(b.exercises);
    const update: Partial<Workout> = {
      name: str(b.name, 120).trim() || existing.name,
      notes: str(b.notes, 2000),
    };
    if (typeof b.startedAt === "string" && !Number.isNaN(Date.parse(b.startedAt))) {
      update.startedAt = new Date(b.startedAt).toISOString();
    }
    if (b.finish && !existing.finishedAt) {
      exercises = exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length);
      if (!exercises.length) return fail("Tick at least one set before finishing (or discard the workout).");
      update.finishedAt = new Date().toISOString();
    } else if (existing.finishedAt) {
      // editing a finished workout from history: keep only ticked sets
      exercises = exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length);
    }
    update.exercises = exercises;

    const db = await getDb();
    const r = await db.collection<Workout>("workouts").findOneAndUpdate({ _id: id }, { $set: update }, { returnDocument: "after" });
    return ok(r);
  });
}

export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const db = await getDb();
    await db.collection<Workout>("workouts").deleteOne({ _id: (await params).id });
    return ok({ ok: true });
  });
}
