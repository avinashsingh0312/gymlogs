import { getDb } from "@/lib/db";
import { body, fail, handle, ok } from "@/lib/api";
import { cleanExercise } from "@/lib/validate";
import type { Exercise } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

/** Edit any exercise (e.g. change which muscles it counts for). */
export function PUT(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const clean = cleanExercise(await body(req));
    if (typeof clean === "string") return fail(clean);
    const db = await getDb();
    const r = await db.collection<Exercise>("exercises").findOneAndUpdate({ _id: id }, { $set: clean }, { returnDocument: "after" });
    if (!r) return fail("Not found", 404);
    return ok(r);
  });
}

/** Only custom exercises that aren't used anywhere can be deleted. */
export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const db = await getDb();
    const ex = await db.collection<Exercise>("exercises").findOne({ _id: id });
    if (!ex) return fail("Not found", 404);
    if (!ex.custom) return fail("Built-in exercises can't be deleted");
    const used =
      (await db.collection("workouts").countDocuments({ "exercises.exerciseId": id }, { limit: 1 })) +
      (await db.collection("routines").countDocuments({ "exercises.exerciseId": id }, { limit: 1 }));
    if (used) return fail("This exercise is used in a workout or routine, so it can't be deleted");
    await db.collection<Exercise>("exercises").deleteOne({ _id: id });
    return ok({ ok: true });
  });
}
