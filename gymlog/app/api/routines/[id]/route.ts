import { getDb } from "@/lib/db";
import { getRoutine } from "@/lib/data";
import { body, fail, handle, ok } from "@/lib/api";
import { cleanRoutineExercises, num, str } from "@/lib/validate";
import type { Routine } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const r = await getRoutine((await params).id);
    return r ? ok(r) : fail("Not found", 404);
  });
}

export function PUT(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const b = await body(req);
    const name = str(b.name, 120).trim();
    if (!name) return fail("Routine name is required");
    const db = await getDb();
    const r = await db.collection<Routine>("routines").findOneAndUpdate(
      { _id: id },
      {
        $set: {
          name,
          notes: str(b.notes, 2000),
          timesPerWeek: Math.min(7, Math.round(num(b.timesPerWeek) ?? 1)),
          exercises: cleanRoutineExercises(b.exercises),
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: "after" },
    );
    return r ? ok(r) : fail("Not found", 404);
  });
}

export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const db = await getDb();
    await db.collection<Routine>("routines").deleteOne({ _id: (await params).id });
    return ok({ ok: true });
  });
}
