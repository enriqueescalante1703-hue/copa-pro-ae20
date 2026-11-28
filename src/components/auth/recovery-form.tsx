"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Copy = { email: string; forgotTitle: string; sendRecovery: string; recoverySent: string };

export function RecoveryForm({ locale, copy }: { locale: string; copy: Copy }) {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const spanish = locale === "es";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(false);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    try {
      const supabase = createClient();
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/${locale}/auth/callback?next=/${locale}/recuperar/nueva`,
      });
      if (requestError) setError(true);
      else setSent(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <p className="auth-kicker">{copy.sendRecovery}</p>
      <h1>{copy.forgotTitle}</h1>
      {sent ? (
        <p className="auth-message is-success" role="status">{copy.recoverySent}</p>
      ) : (
        <form className="auth-form-v2" onSubmit={submit}>
          <label className="auth-field"><span>{copy.email}</span><input name="email" type="email" autoComplete="email" required /></label>
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? "…" : copy.sendRecovery}</button>
          {error && <p className="auth-message" role="alert">{spanish ? "No pudimos enviar el enlace. Inténtalo de nuevo." : "We could not send the link. Please try again."}</p>}
        </form>
      )}
      <p className="auth-switch"><Link href={`/${locale}/login`}>{spanish ? "Volver a ingresar" : "Back to sign in"}</Link></p>
    </>
  );
}
