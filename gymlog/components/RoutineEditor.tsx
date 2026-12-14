"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { analyzeSession } from "@/lib/guard";
import { SET_TYPE_NAME } from "@/lib/muscles";
import { NEXT_TYPE, setLabel } from "@/lib/sets";
import type { Exercise, Routine, RoutineExercise, RoutineSet, Settings, Workout } from "@/lib/types";
import { cx, uid } from "@/lib/util";
import ConfirmButton from "./ConfirmButton";
import ExercisePicker, { muscleLine } from "./ExercisePicker";
import GuardPanel from "./GuardPanel";
import NumInput from "./NumInput";

const newSet = (from?: Partial<RoutineSet>): RoutineSet => ({
  key: uid(),
  type: from?.type ?? "working",
  targetWeight: from?.targetWeight ?? null,
  targetReps: from?.targetReps ?? null,
});

export default function RoutineEditor({
  initial,
  exercises: initialExercises,
  settings,
  history,
}: {
  initial: Routine | null;
  exercises: Exercise[];
  settings: Settings;
  history: Workout[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [timesPerWeek, setTimesPerWeek] = useState(initial?.timesPerWeek ?? 1);
  const [items, setItems] = useState<RoutineExercise[]>(initial?.exercises ?? []);
  const [exercises, setExercises] = useState(initialExercises);
  const [picker, setPicker] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const exMap = useMemo(() => new Map(exercises.map((e) => [e._id, e])), [exercises]);
  const guard = useMemo(
    () =>
      analyzeSession({
        candidate: { name, exercises: items.map((i) => ({ exerciseId: i.exerciseId, sets: i.sets })) },
        history,
        exMap,
        settings,
      }),
    [items, name, history, exMap, settings],
  );

  const upd = (key: string, fn: (e: RoutineExercise) => RoutineExercise) => setItems((l) => l.map((e) => (e.key === key ? fn(e) : e)));
  const updSet = (key: string, sk: string, patch: Partial<RoutineSet>) =>
    upd(key, (e) => ({ ...e, sets: e.sets.map((s) => (s.key === sk ? { ...s, ...patch } : s)) }));
  const move = (i: number, d: -1 | 1) =>
    setItems((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  async function save(start = false) {
    setBusy(true);
    setErr("");
    const res = await fetch(initial ? `/api/routines/${initial._id}` : "/api/routines", {
      method: initial ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, notes, timesPerWeek, exercises: items }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBusy(false);
      return setErr(data.error ?? "Could not save");
    }
    if (start) {
      const r = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routineId: data._id }),
      });
      const wk = await r.json();
      if (r.ok) return router.push(`/workout/${wk._id}`);
      setErr(wk.error ?? "Could not start");
      setBusy(false);
      return;
    }
    router.push("/routines");
    router.refresh();
  }

  async function remove() {
    if (!initial) return;
    await fetch(`/api/routines/${initial._id}`, { method: "DELETE" });
    router.push("/routines");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => router.back()} className="rounded-lg px-1.5 py-1 text-zinc-400 hover:bg-white/5" aria-label="Back">
          ←
        </button>
        <h1 className="text-xl font-bold">{initial ? "Edit routine" : "New routine"}</h1>
      </div>

      <div className="card space-y-3 p-4">
        <div>
          <label className="label">Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Push A" />
        </div>
        <div>
          <label className="label">How often per week</label>
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((n) => (
              <button
                key={n}
                onClick={() => setTimesPerWeek(n)}
                className={cx("flex-1 rounded-lg border py-2 text-sm", timesPerWeek === n ? "border-accent bg-accent/10 text-accent" : "border-white/10 text-zinc-400")}
              >
                {n === 0 ? "Off" : `${n}×`}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-zinc-500">Used by the weekly plan check on the Routines page.</p>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="input min-h-16" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        </div>
      </div>

      <GuardPanel alerts={guard.alerts} loads={guard.loads} title="If you did this today" />

      {items.map((it, i) => {
        const ex = exMap.get(it.exerciseId);
        const exAlerts = guard.alerts.filter((a) => a.exerciseIds.includes(it.exerciseId));
        return (
          <section key={it.key} className="card overflow-hidden">
            <div className="flex items-start gap-2 px-3.5 pt-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-accent">{ex?.name ?? "Unknown"}</p>
                {ex && <p className="truncate text-xs text-zinc-500">{muscleLine(ex)}</p>}
              </div>
              <button className="rounded-lg px-2 py-1 text-zinc-400 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                ↑
              </button>
              <button className="rounded-lg px-2 py-1 text-zinc-400 disabled:opacity-30" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                ↓
              </button>
              <ConfirmButton className="rounded-lg px-2 py-1 text-xs text-rose-400" confirmText="Remove?" onConfirm={() => setItems((l) => l.filter((x) => x.key !== it.key))}>
                ✕
              </ConfirmButton>
            </div>
            {exAlerts.length > 0 && (
              <div className="mx-3.5 mt-1.5 space-y-0.5">
                {exAlerts.map((a) => (
                  <p key={a.id} className={cx("text-xs", a.level === "warning" ? "text-amber-300" : "text-sky-300")}>
                    {a.level === "warning" ? "⚠" : "ℹ"} {a.title}
                  </p>
                ))}
              </div>
            )}
            <input
              className="mx-3.5 mt-2 w-[calc(100%-1.75rem)] bg-transparent text-xs text-zinc-300 outline-none placeholder:text-zinc-600"
              placeholder="+ Note (shown during the workout)"
              value={it.note}
              onChange={(e) => upd(it.key, (x) => ({ ...x, note: e.target.value }))}
            />
            <div className="mt-2">
              <div className="grid grid-cols-[40px_1fr_1fr_32px] gap-2 px-3.5 pb-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                <span className="text-center">Set</span>
                <span className="text-center">Target kg</span>
                <span className="text-center">Target reps</span>
                <span />
              </div>
              {it.sets.map((s, si) => (
                <div key={s.key} className="grid grid-cols-[40px_1fr_1fr_32px] items-center gap-2 border-t border-white/[0.04] px-3.5 py-1.5">
                  <button
                    className={cx("h-8 rounded-lg text-sm font-semibold", s.type === "warmup" ? "text-amber-300" : s.type === "drop" ? "text-sky-300" : s.type === "failure" ? "text-rose-400" : "")}
                    title={`${SET_TYPE_NAME[s.type]} – tap to change`}
                    onClick={() => updSet(it.key, s.key, { type: NEXT_TYPE[s.type] })}
                  >
                    {setLabel(it.sets, si)}
                  </button>
                  <NumInput value={s.targetWeight} placeholder="–" onChange={(v) => updSet(it.key, s.key, { targetWeight: v })} ariaLabel="Target kg" />
                  <NumInput value={s.targetReps} placeholder="–" decimal={false} onChange={(v) => updSet(it.key, s.key, { targetReps: v === null ? null : Math.round(v) })} ariaLabel="Target reps" />
                  <button className="text-zinc-600 hover:text-rose-400" onClick={() => upd(it.key, (x) => ({ ...x, sets: x.sets.filter((y) => y.key !== s.key) }))} aria-label="Delete set">
                    ×
                  </button>
                </div>
              ))}
              <button
                className="w-full border-t border-white/[0.04] py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/[0.03]"
                onClick={() =>
                  upd(it.key, (x) => {
                    const last = x.sets[x.sets.length - 1];
                    return { ...x, sets: [...x.sets, newSet(last ? { targetWeight: last.targetWeight, targetReps: last.targetReps } : undefined)] };
                  })
                }
              >
                + Add set
              </button>
            </div>
          </section>
        );
      })}

      <button className="btn-ghost w-full py-3" onClick={() => setPicker(true)}>
        + Add exercise
      </button>

      {err && <p className="text-sm text-rose-400">{err}</p>}
      <div className="flex gap-2">
        <button className="btn-ghost flex-1" disabled={busy} onClick={() => save(false)}>
          Save
        </button>
        <button className="btn-primary flex-1" disabled={busy || !items.length} onClick={() => save(true)}>
          Save & start
        </button>
      </div>
      {initial && (
        <ConfirmButton className="btn-danger w-full" onConfirm={remove} confirmText="Tap again to delete routine">
          Delete routine
        </ConfirmButton>
      )}

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        exercises={exercises}
        onCreated={(ex) => setExercises((l) => [...l, ex].sort((a, b) => a.name.localeCompare(b.name)))}
        onPick={(ids) =>
          setItems((l) => [...l, ...ids.map((id) => ({ key: uid(), exerciseId: id, note: "", sets: [newSet(), newSet(), newSet()] }))])
        }
      />
    </div>
  );
}
