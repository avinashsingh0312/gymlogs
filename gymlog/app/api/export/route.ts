import { getDb } from "@/lib/db";
import { handle } from "@/lib/api";

/** Full JSON backup of everything (download from Settings). */
export function GET() {
  return handle(async () => {
    const db = await getDb();
    const [workouts, routines, exercises, settings] = await Promise.all([
      db.collection("workouts").find().sort({ startedAt: 1 }).toArray(),
      db.collection("routines").find().toArray(),
      db.collection("exercises").find({ custom: true }).toArray(),
      db.collection("settings").find().toArray(),
    ]);
    const data = { exportedAt: new Date().toISOString(), workouts, routines, customExercises: exercises, settings };
    const date = new Date().toISOString().slice(0, 10);
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="gymlog-backup-${date}.json"`,
      },
    });
  });
}
