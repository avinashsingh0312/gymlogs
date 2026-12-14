import Link from "next/link";
import MuscleBars from "@/components/MuscleBars";
import StartButton from "@/components/StartButton";
import { getActiveWorkout, getExercises, getRecentWorkouts, getRoutines, getSettings, listWorkouts } from "@/lib/data";
import { weeklyLoads } from "@/lib/guard";
import { workoutSetCount, workoutVolume } from "@/lib/stats";
import { fmtDate, fmtDuration } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [active, routines, recent, latest, exercises, settings] = await Promise.all([
    getActiveWorkout(),
    getRoutines(),
    getRecentWorkouts(),
    listWorkouts(5),
    getExercises(),
    getSettings(),
  ]);
  const exMap = new Map(exercises.map((e) => [e._id, e]));
  const loads = weeklyLoads(recent, exMap, settings);
  const over = loads.filter((l) => l.status === "over");
  const weekSets = recent.reduce((n, w) => n + workoutSetCount(w), 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-zinc-500">{fmtDate(new Date().toISOString(), { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="text-2xl font-bold tracking-tight">Let&apos;s train 💪</h1>
      </header>

      {active ? (
        <Link href={`/workout/${active._id}`} className="card flex items-center justify-between border-accent/40 bg-accent/[0.07] p-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-accent">Workout in progress</p>
            <p className="mt-0.5 font-semibold">{active.name}</p>
            <p className="text-xs text-zinc-400">Started {fmtDuration(active.startedAt, null)} ago</p>
          </div>
          <span className="btn-primary">Resume</span>
        </Link>
      ) : (
        <section className="space-y-2">
          <StartButton className="btn-primary w-full py-3.5 text-base">Start empty workout</StartButton>
          {routines.length > 0 && (
            <div className="card divide-y divide-white/[0.06]">
              {routines.slice(0, 6).map((r) => (
                <div key={r._id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.name}</p>
                    <p className="text-xs text-zinc-500">
                      {r.exercises.length} exercises · {r.exercises.reduce((n, e) => n + e.sets.length, 0)} sets
                    </p>
                  </div>
                  <StartButton routineId={r._id} className="btn-ghost px-3 py-2">
                    Start
                  </StartButton>
                </div>
              ))}
            </div>
          )}
          {!routines.length && (
            <Link href="/routines/new" className="btn-ghost w-full">
              + Create your first routine
            </Link>
          )}
        </section>
      )}

      <section className="card p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold">Last 7 days</h2>
          <span className="text-xs text-zinc-500">
            {recent.length} workout{recent.length === 1 ? "" : "s"} · {weekSets} sets
          </span>
        </div>
        {over.length > 0 && (
          <p className="mb-3 rounded-xl bg-amber-400/[0.08] px-3 py-2 text-xs text-amber-200">
            ⚠ Over your weekly limit: {over.map((l) => `${l.label} (${l.total}/${l.max})`).join(", ")}
          </p>
        )}
        <MuscleBars loads={loads} />
        <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
          Working sets per muscle (warm-ups excluded, secondary muscles count ½). Shaded band = target range, line = limit.{" "}
          <Link href="/settings" className="underline">
            Change limits
          </Link>
        </p>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="font-semibold">Recent workouts</h2>
          <Link href="/history" className="text-xs text-zinc-400">
            See all →
          </Link>
        </div>
        {latest.length ? (
          <div className="space-y-2">
            {latest.map((w) => (
              <Link key={w._id} href={`/history/${w._id}`} className="card block p-3.5">
                <div className="flex items-baseline justify-between">
                  <p className="font-medium">{w.name}</p>
                  <p className="text-xs text-zinc-500">{fmtDate(w.startedAt)}</p>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {fmtDuration(w.startedAt, w.finishedAt)} · {workoutSetCount(w)} sets · {workoutVolume(w).toLocaleString("en-IN")} kg
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">No workouts yet.</p>
        )}
      </section>
    </div>
  );
}
