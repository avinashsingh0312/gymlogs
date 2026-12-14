"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function StartButton({
  routineId,
  copyFrom,
  children = "Start",
  className = "btn-primary",
}: {
  routineId?: string;
  copyFrom?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <button
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch("/api/workouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ routineId, copyFrom }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErr(data.error ?? "Could not start");
          setBusy(false);
          return;
        }
        router.push(`/workout/${data._id}`);
      }}
    >
      {busy ? "Starting…" : err ? `${err} – retry` : children}
    </button>
  );
}
