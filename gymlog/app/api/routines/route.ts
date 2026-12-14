import { getDb } from "@/lib/db";
import { getRoutines } from "@/lib/data";
import { body, fail, handle, ok } from "@/lib/api";
import { cleanRoutineExercises, num, str } from "@/lib/validate";
import { uid } from "@/lib/util";
import type { Routine } from "@/lib/types";

export function GET() {
  return handle(async () => ok(await getRoutines()));
}

export function POST(req: Request) {
  return handle(async () => {
    const b = await body(req);
    const name = str(b.name, 120).trim();
    if (!name) return fail("Routine name is required");
    const now = new Date().toISOString();
    const doc: Routine = {
      _id: uid(),
      name,
      notes: str(b.notes, 2000),
      timesPerWeek: Math.min(7, Math.round(num(b.timesPerWeek) ?? 1)),
      exercises: cleanRoutineExercises(b.exercises),
      createdAt: now,
      updatedAt: now,
    };
    const db = await getDb();
    await db.collection<Routine>("routines").insertOne(doc);
    return ok(doc, 201);
  });
}
