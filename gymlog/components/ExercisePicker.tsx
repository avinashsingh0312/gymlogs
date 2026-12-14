"use client";
import { useMemo, useState } from "react";
import { MUSCLES, MUSCLE_LABEL } from "@/lib/muscles";
import type { Exercise, Muscle } from "@/lib/types";
import { cx } from "@/lib/util";
import Sheet from "./Sheet";
import ExerciseForm from "./ExerciseForm";

export function muscleLine(ex: Exercise) {
  return [
    ex.primary.map((m) => MUSCLE_LABEL[m]).join(", "),
    ex.secondary.length ? `+ ${ex.secondary.map((m) => MUSCLE_LABEL[m]).join(", ")}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export default function ExercisePicker({
  open,
  onClose,
  exercises,
  onPick,
  onCreated,
  multiple = true,
  title = "Add exercises",
}: {
  open: boolean;
  onClose: () => void;
  exercises: Exercise[];
  onPick: (ids: string[]) => void;
  onCreated?: (ex: Exercise) => void;
  multiple?: boolean;
  title?: string;
}) {
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<Muscle | "">("");
  const [picked, setPicked] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return exercises.filter(
      (e) =>
        (!muscle || e.primary.includes(muscle) || e.secondary.includes(muscle)) &&
        words.every((w) => e.name.toLowerCase().includes(w)),
    );
  }, [exercises, q, muscle]);

  const close = () => {
    setPicked([]);
    setQ("");
    setCreating(false);
    onClose();
  };

  return (
    <Sheet open={open} onClose={close} title={creating ? "New exercise" : title}>
      {creating ? (
        <ExerciseForm
          onCancel={() => setCreating(false)}
          onSaved={(ex) => {
            onCreated?.(ex);
            setCreating(false);
            if (multiple) setPicked([...picked, ex._id]);
            else {
              onPick([ex._id]);
              close();
            }
          }}
        />
      ) : (
        <div className="space-y-3">
          <input className="input" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
            <button
              onClick={() => setMuscle("")}
              className={cx("shrink-0 rounded-full border px-3 py-1 text-xs", !muscle ? "border-accent text-accent" : "border-white/10 text-zinc-400")}
            >
              All
            </button>
            {MUSCLES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMuscle(m.id)}
                className={cx("shrink-0 rounded-full border px-3 py-1 text-xs", muscle === m.id ? "border-accent text-accent" : "border-white/10 text-zinc-400")}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button className="btn-ghost w-full" onClick={() => setCreating(true)}>
            + Create custom exercise
          </button>
          <ul className="divide-y divide-white/[0.06]">
            {list.map((ex) => {
              const on = picked.includes(ex._id);
              return (
                <li key={ex._id}>
                  <button
                    className="flex w-full items-center gap-3 py-2.5 text-left"
                    onClick={() => {
                      if (!multiple) {
                        onPick([ex._id]);
                        close();
                      } else setPicked(on ? picked.filter((p) => p !== ex._id) : [...picked, ex._id]);
                    }}
                  >
                    <span
                      className={cx(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs",
                        on ? "border-accent bg-accent text-black" : "border-white/20",
                      )}
                    >
                      {on ? picked.indexOf(ex._id) + 1 : ""}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm">{ex.name}</span>
                      <span className="block truncate text-xs text-zinc-500">{muscleLine(ex)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!list.length && <li className="py-6 text-center text-sm text-zinc-500">No exercises match.</li>}
          </ul>
          {multiple && picked.length > 0 && (
            <div className="sticky bottom-0 -mx-4 -mb-4 bg-[#121417] px-4 pb-4 pt-2">
              <button
                className="btn-primary w-full"
                onClick={() => {
                  onPick(picked);
                  close();
                }}
              >
                Add {picked.length} exercise{picked.length > 1 ? "s" : ""}
              </button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
