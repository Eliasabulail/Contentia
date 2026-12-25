"use client";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { authScreenStyles as s } from "./AuthScreen.styles";
import type { AuthScreenProps } from "./AuthScreen.types";
import { useAuthScreen } from "./useAuthScreen";

export function AuthScreen(props: AuthScreenProps) {
  const auth = useAuthScreen(props);
  return (
    <main className={s.root}>
      <div className={s.container}>
        <div className={s.logoRow}>
          <Logo />
        </div>
        <form onSubmit={auth.submit} className={s.form}>
          <h1 className={s.title}>{auth.title}</h1>
          {!auth.isLogin && (
            <div>
              <label className={s.label}>Name</label>
              <input
                className={s.input}
                value={auth.name}
                onChange={(e) => auth.setName(e.target.value)}
                required
              />
            </div>
          )}
          <div>
            <label className={s.label}>Email</label>
            <input
              className={s.input}
              type="email"
              value={auth.email}
              onChange={(e) => auth.setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={s.label}>Password</label>
            <input
              className={s.input}
              type="password"
              value={auth.password}
              onChange={(e) => auth.setPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          {auth.error && <p className={s.error}>{auth.error}</p>}
          {auth.isLogin && <p className={s.demoNote}>{auth.demoNote}</p>}
          <button className={s.submitButton} disabled={auth.busy}>
            {auth.submitLabel}
          </button>
          <p className={s.switchLine}>
            {auth.isLogin ? (
              <>
                New here?{" "}
                <Link className={s.switchLink} href="/signup">
                  Create account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link className={s.switchLink} href="/login">
                  Sign in
                </Link>
              </>
            )}
          </p>
        </form>
      </div>
    </main>
  );
}
