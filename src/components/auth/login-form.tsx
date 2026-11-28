"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type LoginCopy = {
  email: string;
  password: string;
  loginTitle: string;
  loginAction: string;
  googleAction: string;
  or: string;
  noAccount: string;
  createAccount: string;
  forgotPassword: string;
  loginError: string;
  googleError: string;
};

export function LoginForm({ locale, copy, nextPath }: { locale: string; copy: LoginCopy; nextPath: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const form = new FormData(event.currentTarget);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get("email") ?? "").trim().toLowerCase(),
        password: String(form.get("password") ?? ""),
      });
      if (error) setMessage(copy.loginError);
      else window.location.assign(nextPath);
    } catch {
      setMessage(copy.loginError);
    } finally {
      setLoading(false);
    }
  }

  async function continueWithGoogle() {
    setLoading(true);
    setMessage("");
    try {
      const supabase = createClient();
      const callback = new URL(`/${locale}/auth/callback`, window.location.origin);
      callback.searchParams.set("next", nextPath);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callback.toString() },
      });
      if (error) setMessage(copy.googleError);
    } catch {
      setMessage(copy.googleError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <p className="auth-kicker">{copy.loginAction}</p>
      <h1>{copy.loginTitle}</h1>
      <button className="google-button" type="button" onClick={continueWithGoogle} disabled={loading}>
        <span className="google-mark" aria-hidden="true">G</span>{copy.googleAction}
      </button>
      <div className="auth-divider"><span />{copy.or}<span /></div>
      <form className="auth-form-v2" onSubmit={submit}>
        <label className="auth-field"><span>{copy.email}</span><input name="email" type="email" autoComplete="email" required /></label>
        <label className="auth-field"><span>{copy.password}</span><input name="password" type="password" autoComplete="current-password" required /></label>
        <Link className="auth-forgot" href={`/${locale}/recuperar`}>{copy.forgotPassword}</Link>
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? "…" : copy.loginAction}</button>
      </form>
      {message && <p className="auth-message" role="status">{message}</p>}
      <p className="auth-switch">{copy.noAccount} <Link href={`/${locale}/registro`}>{copy.createAccount}</Link></p>
    </>
  );
}
