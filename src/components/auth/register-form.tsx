"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CountrySelect } from "@/components/country-select";
import { createClient } from "@/lib/supabase/client";

type RegisterCopy = {
  firstName: string;
  lastName: string;
  country: string;
  email: string;
  password: string;
  registerTitle: string;
  registerAction: string;
  googleAction: string;
  or: string;
  hasAccount: string;
  loginAction: string;
  registerSuccess: string;
  registerError: string;
  googleError: string;
  countryHelp: string;
  passwordHint: string;
};

export function RegisterForm({ locale, copy, nextPath }: { locale: string; copy: RegisterCopy; nextPath: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const firstName = String(form.get("first_name") ?? "").trim();
    const lastName = String(form.get("last_name") ?? "").trim();
    const countryCode = String(form.get("country_code") ?? "");
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    try {
      const supabase = createClient();
      const callback = new URL(`/${locale}/auth/callback`, window.location.origin);
      callback.searchParams.set("next", nextPath);
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: callback.toString(),
          data: {
            first_name: firstName,
            last_name: lastName,
            country_code: countryCode,
            full_name: `${firstName} ${lastName}`,
            locale,
          },
        },
      });

      if (error) {
        setMessage(copy.registerError);
      } else {
        setSuccess(true);
        setMessage(copy.registerSuccess);
      }
    } catch {
      setMessage(copy.registerError);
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
      <p className="auth-kicker">{copy.registerAction}</p>
      <h1>{copy.registerTitle}</h1>
      <button className="google-button" type="button" onClick={continueWithGoogle} disabled={loading}>
        <GoogleMark />{copy.googleAction}
      </button>
      <div className="auth-divider"><span />{copy.or}<span /></div>

      <form className="auth-form-v2" onSubmit={submit}>
        <div className="auth-name-row">
          <label className="auth-field"><span>{copy.firstName}</span><input name="first_name" autoComplete="given-name" required minLength={2} /></label>
          <label className="auth-field"><span>{copy.lastName}</span><input name="last_name" autoComplete="family-name" required minLength={2} /></label>
        </div>
        <CountrySelect locale={locale} label={copy.country} />
        <p className="auth-help">{copy.countryHelp}</p>
        <label className="auth-field"><span>{copy.email}</span><input name="email" type="email" autoComplete="email" required /></label>
        <label className="auth-field"><span>{copy.password}</span><input name="password" type="password" autoComplete="new-password" required minLength={8} /></label>
        <p className="auth-help">{copy.passwordHint}</p>
        <button className="auth-submit" type="submit" disabled={loading || success}>
          {loading ? "…" : copy.registerAction}
        </button>
      </form>

      {message && <p className={`auth-message${success ? " is-success" : ""}`} role="status">{message}</p>}
      <p className="auth-switch">{copy.hasAccount} <Link href={`/${locale}/login?next=${encodeURIComponent(nextPath)}`}>{copy.loginAction}</Link></p>
    </>
  );
}

function GoogleMark() {
  return <span className="google-mark" aria-hidden="true">G</span>;
}
