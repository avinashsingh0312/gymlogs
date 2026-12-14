"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Workout } from "@/lib/types";
import ConfirmButton from "./ConfirmButton";
import StartButton from "./StartButton";

export default function HistoryActions({ workout }: { workout: Workout }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");

  async function saveAsRoutine() {
    const res = await fetch("/api/routines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: workout.name,
        timesPerWeek: 1,
        exercises: workout.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          note: e.note,
          sets: e.sets.map((s) => ({ type: s.type, targetWeight: s.weight, targetReps: s.reps })),
        })),
      }),
    });
    const data = await res.json();
    if (res.ok) router.push(`/routines/${data._id}`);
    else setMsg(data.error ?? "Could not save");
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <Link href={`/workout/${workout._id}`} className="btn-ghost">
          Edit
        </Link>
        <StartButton copyFrom={workout._id} className="btn-ghost">
          Repeat
        </StartButton>
        <button className="btn-ghost" onClick={saveAsRoutine}>
          As routine
        </button>
      </div>
      {msg && <p className="text-sm text-rose-400">{msg}</p>}
      <ConfirmButton
        className="btn-danger w-full"
        confirmText="Tap again to delete permanently"
        onConfirm={async () => {
          await fetch(`/api/workouts/${workout._id}`, { method: "DELETE" });
          router.push("/history");
          router.refresh();
        }}
      >
        Delete workout
      </ConfirmButton>
    </div>
  );
}
