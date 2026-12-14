"use client";
import { useState } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      window.location.href = "/";
      return;
    }
    setErr((await res.json()).error ?? "Login failed");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-24 max-w-xs space-y-4">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-2xl text-black">🏋️</div>
        <h1 className="text-2xl font-bold">GymLog</h1>
        <p className="text-sm text-zinc-500">Enter your password</p>
      </div>
      <input className="input" type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
      {err && <p className="text-sm text-rose-400">{err}</p>}
      <button className="btn-primary w-full" disabled={busy || !password}>
        {busy ? "Checking…" : "Open"}
      </button>
    </form>
  );
}
