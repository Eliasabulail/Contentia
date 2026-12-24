"use client";
import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { brand } from "@/lib/brand";
const MODE: "login" | "signup" = "signup";
export default function Page() {
  const [email, setEmail] = useState(MODE === "login" ? brand.demoEmail : "");
  const [name, setName] = useState("");
  const [password, setPassword] = useState(MODE === "login" ? "demo1234" : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const res = await fetch(`/api/auth/${MODE}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, name, password }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Something went wrong"); setBusy(false); return; }
    window.location.href = "/studio";
  }
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <form onSubmit={submit} className="card space-y-4">
          <h1 className="text-xl font-extrabold">{MODE === "login" ? "Welcome back" : `Create your ${brand.name} account`}</h1>
          {MODE === "signup" && <div><label className="label">Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>}
          <div><label className="label">Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div><label className="label">Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {MODE === "login" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Demo mode login is prefilled ({brand.demoEmail} / demo1234). Demo data resets on restart.</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Please wait..." : MODE === "login" ? "Sign in" : "Create account"}</button>
          <p className="text-center text-sm text-slate-500">{MODE === "login" ? <>New here? <Link className="font-semibold text-brand-600" href="/signup">Create account</Link></> : <>Already have an account? <Link className="font-semibold text-brand-600" href="/login">Sign in</Link></>}</p>
        </form>
      </div>
    </main>
  );
}
