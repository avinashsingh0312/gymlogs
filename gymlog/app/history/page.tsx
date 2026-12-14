import Link from "next/link";
import { countWorkouts, getExercises, listWorkouts } from "@/lib/data";
import { workoutSetCount, workoutVolume } from "@/lib/stats";
import { fmtDate, fmtDuration } from "@/lib/util";

export const dynamic = "force-dynamic";
const PAGE = 20;

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, parseInt((await searchParams).page ?? "1") || 1);
  const [workouts, total, exercises] = await Promise.all([listWorkouts(PAGE, (page - 1) * PAGE), countWorkouts(), getExercises()]);
  const names = new Map(exercises.map((e) => [e._id, e.name]));
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">History</h1>
      {!workouts.length && <p className="text-sm text-zinc-500">No finished workouts yet.</p>}
      <div className="space-y-2">
        {workouts.map((w) => (
          <Link key={w._id} href={`/history/${w._id}`} className="card block p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate font-semibold">{w.name}</p>
              <p className="shrink-0 text-xs text-zinc-500">{fmtDate(w.startedAt, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500">
              {fmtDuration(w.startedAt, w.finishedAt)} · {workoutSetCount(w)} sets · {workoutVolume(w).toLocaleString("en-IN")} kg
            </p>
            <ul className="mt-2 space-y-0.5 text-xs text-zinc-400">
              {w.exercises.slice(0, 5).map((e) => (
                <li key={e.key} className="truncate">
                  {e.sets.length} × {names.get(e.exerciseId) ?? "Unknown"}
                </li>
              ))}
              {w.exercises.length > 5 && <li className="text-zinc-600">+{w.exercises.length - 5} more</li>}
            </ul>
          </Link>
        ))}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          {page > 1 ? <Link className="btn-ghost" href={`/history?page=${page - 1}`}>← Newer</Link> : <span />}
          <span className="text-zinc-500">
            {page} / {pages}
          </span>
          {page < pages ? <Link className="btn-ghost" href={`/history?page=${page + 1}`}>Older →</Link> : <span />}
        </div>
      )}
    </div>
  );
}
