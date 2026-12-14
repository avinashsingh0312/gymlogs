import Link from "next/link";
import { notFound } from "next/navigation";
import HistoryActions from "@/components/HistoryActions";
import { getDb } from "@/lib/db";
import { getExercises, getWorkout } from "@/lib/data";
import { INTENSITY_LABEL } from "@/lib/muscles";
import { INTENSITY_STYLE, setLabel } from "@/lib/sets";
import { e1rm, exerciseSessions, workoutSetCount, workoutVolume } from "@/lib/stats";
import type { Workout } from "@/lib/types";
import { cx, fmtDate, fmtDuration } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function WorkoutDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const w = await getWorkout(id);
  if (!w) notFound();
  if (!w.finishedAt) {
    return (
      <div className="space-y-3">
        <p>This workout is still in progress.</p>
        <Link className="btn-primary" href={`/workout/${w._id}`}>
          Resume
        </Link>
      </div>
    );
  }
  const exercises = await getExercises();
  const exMap = new Map(exercises.map((e) => [e._id, e]));

  // personal records: compare with everything before this workout
  const ids = [...new Set(w.exercises.map((e) => e.exerciseId))];
  const db = await getDb();
  const earlier = (await db
    .collection<Workout>("workouts")
    .find({ finishedAt: { $ne: null }, startedAt: { $lt: w.startedAt }, "exercises.exerciseId": { $in: ids } })
    .project({ exercises: 1, startedAt: 1, name: 1 })
    .toArray()) as unknown as Workout[];
  const prs = new Map<string, string[]>();
  for (const exId of ids) {
    const before = exerciseSessions(earlier, exId);
    if (!before.length) continue;
    const [now] = exerciseSessions([w], exId);
    if (!now) continue;
    const tags: string[] = [];
    if (now.bestE1rm > Math.max(...before.map((b) => b.bestE1rm))) tags.push("Best est. 1RM");
    if (now.maxWeight > Math.max(...before.map((b) => b.maxWeight))) tags.push("Heaviest weight");
    if (now.volume > Math.max(...before.map((b) => b.volume))) tags.push("Most volume");
    if (tags.length) prs.set(exId, tags);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link href="/history" className="rounded-lg px-1.5 py-1 text-zinc-400 hover:bg-white/5" aria-label="Back">
          ←
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{w.name}</h1>
          <p className="text-xs text-zinc-500">
            {fmtDate(w.startedAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} ·{" "}
            {new Date(w.startedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Duration", fmtDuration(w.startedAt, w.finishedAt)],
          ["Sets", workoutSetCount(w)],
          ["Volume", `${workoutVolume(w).toLocaleString("en-IN")} kg`],
        ].map(([k, v]) => (
          <div key={k} className="card px-2 py-3">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">{k}</p>
            <p className="mt-0.5 font-semibold">{v}</p>
          </div>
        ))}
      </div>

      {w.notes && <p className="card whitespace-pre-wrap p-3.5 text-sm text-zinc-300">{w.notes}</p>}

      {w.exercises.map((e) => {
        const ex = exMap.get(e.exerciseId);
        const pr = prs.get(e.exerciseId);
        return (
          <section key={e.key} className="card p-3.5">
            <div className="flex items-start justify-between gap-2">
              <Link href={`/exercises/${e.exerciseId}`} className="font-semibold text-accent">
                {ex?.name ?? "Unknown"}
              </Link>
              {pr && <span className="chip shrink-0 bg-amber-400/15 text-amber-300">🏆 PR</span>}
            </div>
            {pr && <p className="text-xs text-amber-200/80">{pr.join(" · ")}</p>}
            {e.note && <p className="mt-1 text-xs text-zinc-400">📝 {e.note}</p>}
            <ul className="mt-2 space-y-1.5">
              {e.sets.map((s, i) => (
                <li key={s.key} className="text-sm">
                  <div className="flex items-center gap-3">
                    <span className={cx("w-5 text-center text-xs font-semibold", s.type === "warmup" ? "text-amber-300" : "text-zinc-500")}>{setLabel(e.sets, i)}</span>
                    <span className="tabular-nums">
                      {s.weight ?? 0} kg × {s.reps ?? 0}
                    </span>
                    {s.intensity && (
                      <span className={cx("chip border", INTENSITY_STYLE[s.intensity].on)}>{INTENSITY_LABEL[s.intensity]}</span>
                    )}
                    <span className="ml-auto text-xs tabular-nums text-zinc-600">{s.type !== "warmup" && s.weight ? `~${e1rm(s.weight, s.reps ?? 0)} 1RM` : ""}</span>
                  </div>
                  {s.comment && <p className="ml-8 text-xs text-zinc-400">💬 {s.comment}</p>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <HistoryActions workout={w} />
    </div>
  );
}
