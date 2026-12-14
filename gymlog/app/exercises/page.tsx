import ExerciseBrowser from "@/components/ExerciseBrowser";
import { getDb } from "@/lib/db";
import { getExercises } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function ExercisesPage() {
  const exercises = await getExercises();
  const db = await getDb();
  const rows = await db
    .collection("workouts")
    .aggregate<{ _id: string; n: number }>([
      { $match: { finishedAt: { $ne: null } } },
      { $unwind: "$exercises" },
      { $group: { _id: "$exercises.exerciseId", n: { $sum: 1 } } },
    ])
    .toArray();
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  return <ExerciseBrowser exercises={exercises} counts={counts} />;
}
