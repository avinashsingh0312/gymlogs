"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyzeSession, type GuardAlert } from "@/lib/guard";
import { INTENSITY_LABEL, SET_TYPE_NAME } from "@/lib/muscles";
import { INTENSITY_STYLE, NEXT_TYPE, matchPrevious, setLabel } from "@/lib/sets";
import { suggestion } from "@/lib/stats";
import type { Exercise, Intensity, PreviousPerformance, Settings, Workout, WorkoutExercise, WorkoutSet } from "@/lib/types";
import { cx, fmtDate, uid } from "@/lib/util";
import ConfirmButton from "./ConfirmButton";
import ExercisePicker, { muscleLine } from "./ExercisePicker";
import GuardPanel from "./GuardPanel";
import NumInput from "./NumInput";

type SaveState = "saved" | "saving" | "dirty" | "error";

const newSet = (from?: Partial<WorkoutSet>): WorkoutSet => ({
  key: uid(),
  type: from?.type ?? "working",
  weight: from?.weight ?? null,
  reps: from?.reps ?? null,
  intensity: null,
  comment: "",
  done: false,
});

function useElapsed(start: string, end: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (end) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [end]);
  const s = Math.max(0, Math.floor(((end ? new Date(end).getTime() : now) - new Date(start).getTime()) / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}

export default function WorkoutLogger({
  initial,
  exercises: initialExercises,
  settings,
  history,
  previous: initialPrevious,
}: {
  initial: Workout;
  exercises: Exercise[];
  settings: Settings;
  history: Workout[];
  previous: Record<string, PreviousPerformance>;
}) {
  const router = useRouter();
  const editingFinished = !!initial.finishedAt;
  const localKey = `gymlog-workout-${initial._id}`;

  const [w, setW] = useState<Workout>(initial);
  const [exercises, setExercises] = useState(initialExercises);
  const [prev, setPrev] = useState(initialPrevious);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [picker, setPicker] = useState<null | { mode: "add" } | { mode: "replace"; key: string }>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const exMap = useMemo(() => new Map(exercises.map((e) => [e._id, e])), [exercises]);
  const guard = useMemo(() => analyzeSession({ candidate: w, history, exMap, settings }), [w, history, exMap, settings]);
  const elapsed = useElapsed(w.startedAt, w.finishedAt);

  const wRef = useRef(w);
  wRef.current = w;

  // ---------- saving ----------
  const save = useCallback(
    async (data: Workout, extra: Record<string, unknown> = {}) => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/workouts/${data._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, ...extra }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Save failed");
        try {
          localStorage.setItem(localKey, JSON.stringify({ synced: true, data }));
        } catch {}
        setSaveState("saved");
        return json as Workout;
      } catch (e) {
        setSaveState("error");
        throw e;
      }
    },
    [localKey],
  );

  // restore changes that never reached the server (e.g. lost signal in the gym)
  useEffect(() => {
    if (editingFinished) return;
    try {
      const raw = localStorage.getItem(localKey);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed?.synced === false && parsed.data?._id === initial._id) setW(parsed.data);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // autosave (debounced) for in-progress workouts
  const firstRun = useRef(true);
  useEffect(() => {
    if (editingFinished) {
      if (!firstRun.current) setSaveState("dirty");
      firstRun.current = false;
      return;
    }
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    try {
      localStorage.setItem(localKey, JSON.stringify({ synced: false, data: w }));
    } catch {}
    setSaveState("dirty");
    const t = setTimeout(() => save(w).catch(() => {}), 700);
    return () => clearTimeout(t);
  }, [w, save, localKey, editingFinished]);

  // retry when back online / every 15s after an error
  useEffect(() => {
    if (saveState !== "error" || editingFinished) return;
    const retry = () => save(wRef.current).catch(() => {});
    window.addEventListener("online", retry);
    const t = setInterval(retry, 15000);
    return () => {
      window.removeEventListener("online", retry);
      clearInterval(t);
    };
  }, [saveState, save, editingFinished]);

  // ---------- state helpers ----------
  const updEx = (key: string, fn: (e: WorkoutExercise) => WorkoutExercise) =>
    setW((cur) => ({ ...cur, exercises: cur.exercises.map((e) => (e.key === key ? fn(e) : e)) }));
  const updSet = (exKey: string, setKey: string, patch: Partial<WorkoutSet>) =>
    updEx(exKey, (e) => ({ ...e, sets: e.sets.map((s) => (s.key === setKey ? { ...s, ...patch } : s)) }));

  async function loadPrevious(ids: string[]) {
    const missing = ids.filter((id) => !prev[id]);
    if (!missing.length) return;
    try {
      const res = await fetch(`/api/previous?ids=${missing.join(",")}&exclude=${w._id}`);
      if (res.ok) {
        const data = await res.json();
        setPrev((p) => ({ ...p, ...data }));
        return data as Record<string, PreviousPerformance>;
      }
    } catch {}
  }

  async function addExercises(ids: string[]) {
    const fetched = (await loadPrevious(ids)) ?? {};
    const all = { ...prev, ...fetched };
    setW((cur) => ({
      ...cur,
      exercises: [
        ...cur.exercises,
        ...ids.map((id) => {
          const p = all[id];
          const sets = p?.sets.length ? p.sets.map((s) => newSet({ type: s.type })) : [newSet(), newSet(), newSet()];
          return { key: uid(), exerciseId: id, note: "", sets };
        }),
      ],
    }));
  }

  function move(key: string, dir: -1 | 1) {
    setW((cur) => {
      const list = [...cur.exercises];
      const i = list.findIndex((e) => e.key === key);
      const j = i + dir;
      if (j < 0 || j >= list.length) return cur;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...cur, exercises: list };
    });
  }

  function toggleDone(e: WorkoutExercise, s: WorkoutSet, i: number) {
    if (s.done) return updSet(e.key, s.key, { done: false });
    const p = matchPrevious(prev[e.exerciseId]?.sets, e.sets, i);
    const weight = s.weight ?? p?.weight ?? null;
    const reps = s.reps ?? p?.reps ?? null;
    if (!reps) {
      setFlash(s.key);
      setTimeout(() => setFlash(null), 900);
      return;
    }
    updSet(e.key, s.key, { done: true, weight, reps });
  }

  const unticked = w.exercises.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0);
  const ticked = w.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);

  async function finish() {
    setBusy(true);
    setError("");
    try {
      if (editingFinished) await save(w);
      else await save(w, { finish: true });
      try {
        localStorage.removeItem(localKey);
      } catch {}
      router.push(`/history/${w._id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
      setBusy(false);
    }
  }

  async function discard() {
    setBusy(true);
    await fetch(`/api/workouts/${w._id}`, { method: "DELETE" });
    try {
      localStorage.removeItem(localKey);
    } catch {}
    router.push("/");
    router.refresh();
  }

  const alertsFor = (exerciseId: string): GuardAlert[] => guard.alerts.filter((a) => a.exerciseIds.includes(exerciseId));

  return (
    <div className="-mt-5">
      {/* header */}
      <header className="sticky top-0 z-20 -mx-4 mb-4 border-b border-white/[0.07] bg-[#0b0c0e]/95 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur">
        <div className="flex items-center gap-2">
          <Link href={editingFinished ? `/history/${w._id}` : "/"} className="rounded-lg px-1.5 py-1 text-zinc-400 hover:bg-white/5" aria-label="Back">
            ←
          </Link>
          <input
            className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
            value={w.name}
            onChange={(e) => setW({ ...w, name: e.target.value })}
          />
          {!editingFinished && unticked > 0 && ticked > 0 ? (
            <ConfirmButton className="btn-primary px-3 py-2" onConfirm={finish} disabled={busy} confirmText={`Drop ${unticked} unticked?`}>
              Finish
            </ConfirmButton>
          ) : (
            <button className="btn-primary px-3 py-2" onClick={finish} disabled={busy || (!editingFinished && !ticked)}>
              {editingFinished ? "Save" : "Finish"}
            </button>
          )}
        </div>
        <div className="mt-1 flex items-center gap-3 pl-9 text-xs text-zinc-500">
          <span className="tabular-nums">⏱ {elapsed}</span>
          <span>{ticked} sets done</span>
          <span
            className={cx(
              "ml-auto",
              saveState === "error" ? "text-rose-400" : saveState === "saved" ? "text-zinc-600" : "text-zinc-400",
            )}
          >
            {editingFinished
              ? saveState === "dirty"
                ? "Unsaved changes"
                : "Editing past workout"
              : saveState === "saved"
                ? "Saved"
                : saveState === "error"
                  ? "Offline – saved on phone, will retry"
                  : "Saving…"}
          </span>
        </div>
        {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
      </header>

      <div className="space-y-4">
        <GuardPanel alerts={guard.alerts} loads={guard.loads} title="Weekly guard (last 7 days)" />

        {w.exercises.length === 0 && (
          <div className="card px-4 py-10 text-center">
            <p className="text-sm text-zinc-400">No exercises yet.</p>
            <p className="mt-1 text-xs text-zinc-500">Tip: tap a set number to mark it as a warm-up (W), drop set (D) or failure set (F).</p>
          </div>
        )}

        {w.exercises.map((e, ei) => {
          const ex = exMap.get(e.exerciseId);
          const p = prev[e.exerciseId];
          const tip = suggestion(p);
          const exAlerts = alertsFor(e.exerciseId);
          return (
            <section key={e.key} className="card overflow-hidden">
              <div className="flex items-start gap-2 px-3.5 pt-3.5">
                <div className="min-w-0 flex-1">
                  <Link href={`/exercises/${e.exerciseId}`} className="block truncate font-semibold text-accent">
                    {ex?.name ?? "Unknown exercise"}
                  </Link>
                  {ex && <p className="truncate text-xs text-zinc-500">{muscleLine(ex)}</p>}
                </div>
                <button className="rounded-lg px-2 py-1 text-zinc-400 hover:bg-white/5" onClick={() => setMenu(menu === e.key ? null : e.key)} aria-label="Exercise menu">
                  ⋯
                </button>
              </div>

              {menu === e.key && (
                <div className="mx-3.5 mt-2 flex flex-wrap gap-1.5">
                  <button className="btn-ghost px-3 py-1.5 text-xs" disabled={ei === 0} onClick={() => move(e.key, -1)}>
                    ↑ Up
                  </button>
                  <button className="btn-ghost px-3 py-1.5 text-xs" disabled={ei === w.exercises.length - 1} onClick={() => move(e.key, 1)}>
                    ↓ Down
                  </button>
                  <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { setPicker({ mode: "replace", key: e.key }); setMenu(null); }}>
                    Replace
                  </button>
                  <ConfirmButton
                    className="btn-danger px-3 py-1.5 text-xs"
                    confirmText="Remove?"
                    onConfirm={() => {
                      setW((cur) => ({ ...cur, exercises: cur.exercises.filter((x) => x.key !== e.key) }));
                      setMenu(null);
                    }}
                  >
                    Remove
                  </ConfirmButton>
                </div>
              )}

              {/* guard alerts for this exercise */}
              {exAlerts.length > 0 && (
                <div className="mx-3.5 mt-2 space-y-1">
                  {exAlerts.map((a) => (
                    <p key={a.id} className={cx("text-xs", a.level === "warning" ? "text-amber-300" : "text-sky-300")}>
                      {a.level === "warning" ? "⚠" : "ℹ"} {a.title}
                    </p>
                  ))}
                </div>
              )}

              {/* last time */}
              {p && (
                <div className="mx-3.5 mt-2 rounded-xl bg-white/[0.03] px-3 py-2 text-xs text-zinc-400">
                  <span className="text-zinc-500">Last time · {fmtDate(p.date)}</span>
                  {p.note && <p className="mt-0.5 text-zinc-300">📝 {p.note}</p>}
                  {tip && <p className="mt-0.5 text-accent/90">↗ {tip}</p>}
                </div>
              )}

              <input
                className="mx-3.5 mt-2 w-[calc(100%-1.75rem)] bg-transparent text-xs text-zinc-300 outline-none placeholder:text-zinc-600"
                placeholder="+ Note for this exercise (seat height, grip…)"
                value={e.note}
                onChange={(ev) => updEx(e.key, (x) => ({ ...x, note: ev.target.value }))}
              />

              {/* sets */}
              <div className="mt-2">
                <div className="grid grid-cols-[34px_1fr_64px_56px_40px] gap-1.5 px-3.5 pb-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                  <span className="text-center">Set</span>
                  <span>Previous</span>
                  <span className="text-center">kg</span>
                  <span className="text-center">Reps</span>
                  <span className="text-center">✓</span>
                </div>
                {e.sets.map((s, i) => {
                  const ps = matchPrevious(p?.sets, e.sets, i);
                  return (
                    <div
                      key={s.key}
                      className={cx("border-t border-white/[0.04] px-3.5 py-1.5", s.done && "bg-accent/[0.06]", flash === s.key && "bg-rose-500/10")}
                    >
                      <div className="grid grid-cols-[34px_1fr_64px_56px_40px] items-center gap-1.5">
                        <button
                          className={cx(
                            "h-8 rounded-lg text-sm font-semibold",
                            s.type === "warmup" ? "text-amber-300" : s.type === "drop" ? "text-sky-300" : s.type === "failure" ? "text-rose-400" : "text-zinc-200",
                          )}
                          title={`${SET_TYPE_NAME[s.type]} – tap to change`}
                          onClick={() => updSet(e.key, s.key, { type: NEXT_TYPE[s.type] })}
                        >
                          {setLabel(e.sets, i)}
                        </button>
                        <button
                          className="flex min-w-0 items-center gap-1.5 text-left text-xs text-zinc-500"
                          onClick={() => ps && updSet(e.key, s.key, { weight: ps.weight, reps: ps.reps })}
                          title="Copy last time's numbers"
                        >
                          {ps ? (
                            <>
                              <span className="truncate tabular-nums">
                                {ps.weight ?? 0}×{ps.reps ?? 0}
                              </span>
                              {ps.intensity && <span className={cx("h-2 w-2 shrink-0 rounded-full", INTENSITY_STYLE[ps.intensity].dot)} title={INTENSITY_LABEL[ps.intensity]} />}
                            </>
                          ) : (
                            "–"
                          )}
                        </button>
                        <NumInput
                          ariaLabel="Weight in kg"
                          value={s.weight}
                          placeholder={ps?.weight != null ? String(ps.weight) : "kg"}
                          onChange={(v) => updSet(e.key, s.key, { weight: v })}
                        />
                        <NumInput
                          ariaLabel="Reps"
                          decimal={false}
                          value={s.reps}
                          placeholder={ps?.reps != null ? String(ps.reps) : "reps"}
                          onChange={(v) => updSet(e.key, s.key, { reps: v === null ? null : Math.round(v) })}
                        />
                        <button
                          aria-label={s.done ? "Mark not done" : "Mark done"}
                          className={cx(
                            "flex h-8 items-center justify-center rounded-lg text-sm font-bold",
                            s.done ? "bg-accent text-black" : "bg-white/[0.06] text-zinc-500",
                          )}
                          onClick={() => toggleDone(e, s, i)}
                        >
                          ✓
                        </button>
                      </div>

                      {/* last time's comment for this set */}
                      {ps?.comment && (
                        <p className="ml-[40px] mt-1 text-xs text-amber-200/80">
                          💬 Last time: “{ps.comment}”
                          {ps.intensity && <span className="text-zinc-500"> · {INTENSITY_LABEL[ps.intensity]}</span>}
                        </p>
                      )}

                      {/* intensity + comment */}
                      <div className="ml-[40px] mt-1.5 flex items-center gap-1">
                        {(["easy", "moderate", "tough"] as Intensity[]).map((lvl) => (
                          <button
                            key={lvl}
                            className={cx(
                              "rounded-full border px-2 py-0.5 text-[11px]",
                              s.intensity === lvl ? INTENSITY_STYLE[lvl].on : "border-white/10 text-zinc-500",
                            )}
                            onClick={() => updSet(e.key, s.key, { intensity: s.intensity === lvl ? null : lvl })}
                          >
                            {INTENSITY_LABEL[lvl]}
                          </button>
                        ))}
                        <input
                          className="ml-1 min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-0.5 text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:bg-white/[0.04]"
                          placeholder="Comment…"
                          value={s.comment}
                          onChange={(ev) => updSet(e.key, s.key, { comment: ev.target.value })}
                        />
                        <button
                          className="px-1 text-zinc-600 hover:text-rose-400"
                          aria-label="Delete set"
                          onClick={() => updEx(e.key, (x) => ({ ...x, sets: x.sets.filter((y) => y.key !== s.key) }))}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  className="w-full border-t border-white/[0.04] py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/[0.03]"
                  onClick={() =>
                    updEx(e.key, (x) => {
                      const last = x.sets[x.sets.length - 1];
                      return { ...x, sets: [...x.sets, newSet(last ? { weight: last.weight, reps: last.reps } : undefined)] };
                    })
                  }
                >
                  + Add set
                </button>
              </div>
            </section>
          );
        })}

        <button className="btn-ghost w-full py-3" onClick={() => setPicker({ mode: "add" })}>
          + Add exercise
        </button>

        <div>
          <label className="label">Workout notes</label>
          <textarea
            className="input min-h-20"
            placeholder="How did it go? Sleep, energy, anything to remember…"
            value={w.notes}
            onChange={(e) => setW({ ...w, notes: e.target.value })}
          />
        </div>

        {!editingFinished && (
          <ConfirmButton className="btn-danger w-full" onConfirm={discard} disabled={busy} confirmText="Tap again to delete this workout">
            Discard workout
          </ConfirmButton>
        )}
      </div>

      <ExercisePicker
        open={!!picker}
        multiple={picker?.mode !== "replace"}
        title={picker?.mode === "replace" ? "Replace exercise" : "Add exercises"}
        onClose={() => setPicker(null)}
        exercises={exercises}
        onCreated={(ex) => setExercises((list) => [...list, ex].sort((a, b) => a.name.localeCompare(b.name)))}
        onPick={(ids) => {
          if (picker?.mode === "replace") {
            const key = picker.key;
            updEx(key, (x) => ({ ...x, exerciseId: ids[0] }));
            loadPrevious(ids);
          } else addExercises(ids);
        }}
      />
    </div>
  );
}
