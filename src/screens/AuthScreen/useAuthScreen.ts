import { useState } from "react";
import { brand } from "@/lib/brand";
import { authAdapter } from "@/lib/adapters/auth.adapter";
import type { AuthScreenProps } from "./AuthScreen.types";

export function useAuthScreen({ mode }: AuthScreenProps) {
  const [email, setEmail] = useState(mode === "login" ? brand.demoEmail : "");
  const [name, setName] = useState("");
  const [password, setPassword] = useState(mode === "login" ? "demo1234" : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isLogin = mode === "login";
  const title = isLogin ? "Welcome back" : `Create your ${brand.name} account`;
  const submitLabel = busy ? "Please wait..." : isLogin ? "Sign in" : "Create account";
  const demoNote = `Demo mode login is prefilled (${brand.demoEmail} / demo1234). Demo data resets on restart.`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authAdapter.authenticate(mode, { email, name, password });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
      return;
    }
    window.location.href = "/studio";
  }

  return {
    isLogin,
    title,
    submitLabel,
    demoNote,
    email,
    setEmail,
    name,
    setName,
    password,
    setPassword,
    error,
    busy,
    submit,
  };
}
