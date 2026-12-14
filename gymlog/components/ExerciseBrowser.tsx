"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { MUSCLES } from "@/lib/muscles";
import type { Exercise, Muscle } from "@/lib/types";
import { cx } from "@/lib/util";
import ExerciseForm from "./ExerciseForm";
import { muscleLine } from "./ExercisePicker";
import Sheet from "./Sheet";

export default function ExerciseBrowser({ exercises, counts }: { exercises: Exercise[]; counts: Record<string, number> }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<Muscle | "">("");
  const [onlyUsed, setOnlyUsed] = useState(false);
  const [creating, setCreating] = useState(false);

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return exercises.filter(
      (e) =>
        (!muscle || e.primary.includes(muscle) || e.secondary.includes(muscle)) &&
        (!onlyUsed || counts[e._id]) &&
        words.every((w) => e.name.toLowerCase().includes(w)),
    );
  }, [exercises, q, muscle, onlyUsed, counts]);

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Exercises</h1>
        <button className="btn-primary" onClick={() => setCreating(true)}>
          + New
        </button>
      </header>
      <input className="input" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
        <button
          onClick={() => setOnlyUsed(!onlyUsed)}
          className={cx("shrink-0 rounded-full border px-3 py-1 text-xs", onlyUsed ? "border-accent text-accent" : "border-white/10 text-zinc-400")}
        >
          Done before
        </button>
        <button onClick={() => setMuscle("")} className={cx("shrink-0 rounded-full border px-3 py-1 text-xs", !muscle ? "border-accent text-accent" : "border-white/10 text-zinc-400")}>
          All muscles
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
      <ul className="card divide-y divide-white/[0.06]">
        {list.map((e) => (
          <li key={e._id}>
            <Link href={`/exercises/${e._id}`} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0">
                <span className="block truncate text-sm">
                  {e.name} {e.custom && <span className="chip ml-1 bg-white/10 text-zinc-400">custom</span>}
                </span>
                <span className="block truncate text-xs text-zinc-500">{muscleLine(e)}</span>
              </span>
              {counts[e._id] ? <span className="shrink-0 text-xs text-zinc-500">{counts[e._id]}×</span> : null}
            </Link>
          </li>
        ))}
        {!list.length && <li className="px-4 py-8 text-center text-sm text-zinc-500">Nothing found.</li>}
      </ul>
      <Sheet open={creating} onClose={() => setCreating(false)} title="New exercise">
        <ExerciseForm
          onCancel={() => setCreating(false)}
          onSaved={(ex) => {
            setCreating(false);
            router.push(`/exercises/${ex._id}`);
          }}
        />
      </Sheet>
    </div>
  );
}
