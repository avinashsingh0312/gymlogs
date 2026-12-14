import Link from "next/link";
import { notFound } from "next/navigation";
import ExerciseEditButton from "@/components/ExerciseEditButton";
import ProgressChart from "@/components/ProgressChart";
import { getExercise, getExerciseWorkouts } from "@/lib/data";
import { EQUIPMENT_LABEL, INTENSITY_LABEL, MUSCLE_LABEL, PATTERN_LABEL } from "@/lib/muscles";
import { INTENSITY_STYLE, setLabel } from "@/lib/sets";
import { exerciseSessions } from "@/lib/stats";
import { cx, fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";

export default async function ExerciseProgress({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ex = await getExercise(id);
  if (!ex) notFound();
  const sessions = exerciseSessions(await getExerciseWorkouts(id), id);
  const best = (k: "bestE1rm" | "maxWeight" | "maxReps" | "volume") =>
    sessions.reduce<{ v: number; date: string } | null>((b, s) => (s[k] > (b?.v ?? 0) ? { v: s[k], date: s.date } : b), null);
  const stats = [
    { label: "Est. 1RM", b: best("bestE1rm"), unit: "kg" },
    { label: "Heaviest", b: best("maxWeight"), unit: "kg" },
    { label: "Best reps", b: best("maxReps"), unit: "" },
    { label: "Best volume", b: best("volume"), unit: "kg" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2">
        <Link href="/exercises" className="rounded-lg px-1.5 py-1 text-zinc-400 hover:bg-white/5" aria-label="Back">
          ←
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold">{ex.name}</h1>
          <p className="text-xs text-zinc-500">
            {EQUIPMENT_LABEL[ex.equipment]} · {PATTERN_LABEL[ex.pattern]}
          </p>
        </div>
        <ExerciseEditButton exercise={ex} canDelete={!!ex.custom && sessions.length === 0} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ex.primary.map((m) => (
          <span key={m} className="chip bg-accent/15 text-accent">
            {MUSCLE_LABEL[m]}
          </span>
        ))}
        {ex.secondary.map((m) => (
          <span key={m} className="chip bg-sky-400/10 text-sky-300">
            {MUSCLE_LABEL[m]} ½
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="card p-3">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">{s.label}</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums">{s.b ? `${s.b.v.toLocaleString("en-IN")} ${s.unit}` : "–"}</p>
            {s.b && <p className="text-[11px] text-zinc-500">{fmtDate(s.b.date)}</p>}
          </div>
        ))}
      </div>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">Progress</h2>
        <ProgressChart sessions={sessions} />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">History ({sessions.length})</h2>
        {!sessions.length && <p className="text-sm text-zinc-500">Not done yet.</p>}
        <div className="space-y-2">
          {[...sessions].reverse().map((s) => (
            <Link key={s.workoutId} href={`/history/${s.workoutId}`} className="card block p-3.5">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-medium">{fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
                <p className="text-xs text-zinc-500">{s.workoutName}</p>
              </div>
              {s.note && <p className="mt-1 text-xs text-zinc-400">📝 {s.note}</p>}
              <ul className="mt-1.5 space-y-1">
                {s.sets.map((set, i) => (
                  <li key={set.key} className="text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className={cx("w-4 text-center text-xs font-semibold", set.type === "warmup" ? "text-amber-300" : "text-zinc-500")}>
                        {setLabel(s.sets, i)}
                      </span>
                      <span className="tabular-nums">
                        {set.weight ?? 0} × {set.reps ?? 0}
                      </span>
                      {set.intensity && <span className={cx("chip border", INTENSITY_STYLE[set.intensity].on)}>{INTENSITY_LABEL[set.intensity]}</span>}
                    </div>
                    {set.comment && <p className="ml-7 text-xs text-zinc-400">💬 {set.comment}</p>}
                  </li>
                ))}
              </ul>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
