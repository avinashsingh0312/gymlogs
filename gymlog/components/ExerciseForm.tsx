"use client";
import { useState } from "react";
import { EQUIPMENT_LABEL, MUSCLES, PATTERN_LABEL } from "@/lib/muscles";
import type { Equipment, Exercise, Muscle, Pattern } from "@/lib/types";
import { cx } from "@/lib/util";

/** Create or edit an exercise. Muscle tagging drives the weekly guard. */
export default function ExerciseForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: Exercise;
  onSaved: (ex: Exercise) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [equipment, setEquipment] = useState<Equipment>(initial?.equipment ?? "dumbbell");
  const [pattern, setPattern] = useState<Pattern>(initial?.pattern ?? "other");
  const [primary, setPrimary] = useState<Muscle[]>(initial?.primary ?? []);
  const [secondary, setSecondary] = useState<Muscle[]>(initial?.secondary ?? []);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // tap cycles: none -> primary -> secondary -> none
  const cycle = (m: Muscle) => {
    if (primary.includes(m)) {
      setPrimary(primary.filter((x) => x !== m));
      setSecondary([...secondary, m]);
    } else if (secondary.includes(m)) {
      setSecondary(secondary.filter((x) => x !== m));
    } else setPrimary([...primary, m]);
  };

  async function save() {
    setBusy(true);
    setErr("");
    const res = await fetch(initial ? `/api/exercises/${initial._id}` : "/api/exercises", {
      method: initial ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, equipment, pattern, primary, secondary }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(data.error ?? "Could not save");
    onSaved(data);
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="label">Name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Incline Cable Fly" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Equipment</label>
          <select className="input" value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>
            {Object.entries(EQUIPMENT_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Movement</label>
          <select className="input" value={pattern} onChange={(e) => setPattern(e.target.value as Pattern)}>
            {Object.entries(PATTERN_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Muscles</label>
        <p className="mb-2 text-xs text-zinc-500">
          Tap once for <span className="text-accent">primary</span> (counts as 1 set), twice for <span className="text-sky-300">secondary</span> (counts as ½), three times to clear.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {MUSCLES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => cycle(m.id)}
              className={cx(
                "rounded-full border px-3 py-1.5 text-xs",
                primary.includes(m.id)
                  ? "border-accent bg-accent/15 text-accent"
                  : secondary.includes(m.id)
                    ? "border-sky-400/60 bg-sky-400/10 text-sky-300"
                    : "border-white/10 text-zinc-400",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      {err && <p className="text-sm text-rose-400">{err}</p>}
      <div className="flex gap-2">
        {onCancel && (
          <button className="btn-ghost flex-1" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn-primary flex-1" onClick={save} disabled={busy}>
          {busy ? "Saving…" : initial ? "Save changes" : "Create exercise"}
        </button>
      </div>
    </div>
  );
}
