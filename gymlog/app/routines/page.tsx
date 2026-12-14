import Link from "next/link";
import MuscleBars from "@/components/MuscleBars";
import StartButton from "@/components/StartButton";
import { AlertItem } from "@/components/GuardPanel";
import { getExercises, getRoutines, getSettings } from "@/lib/data";
import { analyzePlan } from "@/lib/guard";
import { MUSCLE_LABEL } from "@/lib/muscles";
import type { Muscle } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RoutinesPage() {
  const [routines, exercises, settings] = await Promise.all([getRoutines(), getExercises(), getSettings()]);
  const exMap = new Map(exercises.map((e) => [e._id, e]));
  const plan = analyzePlan(routines, exMap, settings);
  const active = routines.filter((r) => r.timesPerWeek > 0);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Routines</h1>
        <Link href="/routines/new" className="btn-primary">
          + New
        </Link>
      </header>

      {routines.length === 0 ? (
        <div className="card px-4 py-10 text-center text-sm text-zinc-400">
          No routines yet. Create one like &quot;Push&quot;, &quot;Pull&quot;, &quot;Legs&quot; and set how often you do it per week.
        </div>
      ) : (
        <div className="space-y-2">
          {routines.map((r) => {
            const muscles = new Set<Muscle>();
            r.exercises.forEach((e) => exMap.get(e.exerciseId)?.primary.forEach((m) => muscles.add(m)));
            return (
              <div key={r._id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/routines/${r._id}`} className="min-w-0">
                    <p className="truncate font-semibold">{r.name}</p>
                    <p className="text-xs text-zinc-500">
                      {r.exercises.length} exercises · {r.exercises.reduce((n, e) => n + e.sets.length, 0)} sets ·{" "}
                      {r.timesPerWeek ? `${r.timesPerWeek}×/week` : "not in plan"}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                      {r.exercises.map((e) => exMap.get(e.exerciseId)?.name).filter(Boolean).join(", ") || "Empty"}
                    </p>
                    {muscles.size > 0 && (
                      <p className="mt-1 text-[11px] text-zinc-500">{[...muscles].map((m) => MUSCLE_LABEL[m]).join(" · ")}</p>
                    )}
                  </Link>
                  <div className="flex shrink-0 flex-col gap-1.5">
                    <StartButton routineId={r._id} className="btn-primary px-3 py-2">
                      Start
                    </StartButton>
                    <Link href={`/routines/${r._id}`} className="btn-ghost px-3 py-2">
                      Edit
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {active.length > 0 && (
        <section className="card space-y-3 p-4">
          <div>
            <h2 className="font-semibold">Weekly plan check</h2>
            <p className="text-xs text-zinc-500">
              {active.map((r) => `${r.name} ×${r.timesPerWeek}`).join(" + ")} — total planned working sets per muscle in a week.
            </p>
          </div>
          {plan.alerts.length > 0 ? (
            <div className="space-y-2">
              {plan.alerts.map((a) => (
                <AlertItem key={a.id} a={a} />
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent">✓ Your weekly plan is within all limits.</p>
          )}
          <MuscleBars loads={plan.loads} showAdding />
        </section>
      )}
    </div>
  );
}
