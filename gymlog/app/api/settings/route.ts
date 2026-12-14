import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { body, handle, ok } from "@/lib/api";
import { cleanSettings } from "@/lib/validate";
import { DEFAULT_SETTINGS } from "@/lib/muscles";
import type { Settings } from "@/lib/types";

export function GET() {
  return handle(async () => ok(await getSettings()));
}

export function PUT(req: Request) {
  return handle(async () => {
    const b = await body(req);
    const next = b.reset ? DEFAULT_SETTINGS : cleanSettings(b, await getSettings());
    const db = await getDb();
    await db.collection<Settings>("settings").replaceOne({ _id: "settings" }, next, { upsert: true });
    return ok(next);
  });
}
