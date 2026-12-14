"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Exercise } from "@/lib/types";
import ConfirmButton from "./ConfirmButton";
import ExerciseForm from "./ExerciseForm";
import Sheet from "./Sheet";

export default function ExerciseEditButton({ exercise, canDelete }: { exercise: Exercise; canDelete: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOpen(true)}>
        Edit
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Edit exercise">
        <ExerciseForm
          initial={exercise}
          onCancel={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            router.refresh();
          }}
        />
        {canDelete && (
          <div className="mt-4 border-t border-white/[0.07] pt-4">
            <ConfirmButton
              className="btn-danger w-full"
              onConfirm={async () => {
                const res = await fetch(`/api/exercises/${exercise._id}`, { method: "DELETE" });
                if (res.ok) router.push("/exercises");
                else setErr((await res.json()).error);
              }}
            >
              Delete exercise
            </ConfirmButton>
            {err && <p className="mt-2 text-sm text-rose-400">{err}</p>}
          </div>
        )}
      </Sheet>
    </>
  );
}
