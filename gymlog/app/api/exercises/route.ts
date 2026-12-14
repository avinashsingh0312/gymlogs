import { getDb } from "@/lib/db";
import { getExercises } from "@/lib/data";
import { body, fail, handle, ok } from "@/lib/api";
import { cleanExercise } from "@/lib/validate";
import { uid } from "@/lib/util";
import type { Exercise } from "@/lib/types";

export function GET() {
  return handle(async () => ok(await getExercises()));
}

export function POST(req: Request) {
  return handle(async () => {
    const clean = cleanExercise(await body(req));
    if (typeof clean === "string") return fail(clean);
    const db = await getDb();
    const exists = await db
      .collection<Exercise>("exercises")
      .findOne({ name: { $regex: `^${clean.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
    if (exists) return fail(`"${exists.name}" already exists`);
    const doc: Exercise = { _id: `custom-${uid()}`, ...clean, custom: true, createdAt: new Date().toISOString() };
    await db.collection<Exercise>("exercises").insertOne(doc);
    return ok(doc, 201);
  });
}
