"use client";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SessionPoint } from "@/lib/stats";
import { cx } from "@/lib/util";

const METRICS = [
  { key: "bestE1rm", label: "Est. 1RM", unit: "kg" },
  { key: "maxWeight", label: "Heaviest", unit: "kg" },
  { key: "volume", label: "Volume", unit: "kg" },
  { key: "maxReps", label: "Best reps", unit: "reps" },
] as const;

export default function ProgressChart({ sessions }: { sessions: SessionPoint[] }) {
  const bodyweight = sessions.every((s) => s.maxWeight === 0);
  const [metric, setMetric] = useState<(typeof METRICS)[number]["key"]>(bodyweight ? "maxReps" : "bestE1rm");
  const m = METRICS.find((x) => x.key === metric)!;
  const data = sessions.map((s) => ({
    date: new Date(s.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    value: s[metric],
  }));

  if (sessions.length < 2) return <p className="py-6 text-center text-sm text-zinc-500">Log this exercise at least twice to see a chart.</p>;

  return (
    <div>
      <div className="mb-3 flex gap-1">
        {METRICS.filter((x) => !bodyweight || x.key === "maxReps").map((x) => (
          <button
            key={x.key}
            onClick={() => setMetric(x.key)}
            className={cx("flex-1 rounded-lg border py-1.5 text-xs", metric === x.key ? "border-accent bg-accent/10 text-accent" : "border-white/10 text-zinc-400")}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={{ background: "#15171b", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }}
              labelStyle={{ color: "#a1a1aa" }}
              formatter={(v) => [`${v} ${m.unit}`, m.label]}
            />
            <Line type="monotone" dataKey="value" stroke="#c6f432" strokeWidth={2.5} dot={{ r: 3, fill: "#c6f432" }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
