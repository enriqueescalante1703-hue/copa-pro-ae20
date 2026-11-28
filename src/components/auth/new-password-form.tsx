"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function NewPasswordForm({ locale, passwordLabel }: { locale: string; passwordLabel: string }) {
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  const spanish = locale === "es";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmation = String(form.get("confirm_password") ?? "");
    if (password !== confirmation) {
      setMessage(spanish ? "Las contraseñas no coinciden." : "The passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) setMessage(spanish ? "No pudimos cambiar la contraseña. Solicita un enlace nuevo e inténtalo otra vez." : "We could not update your password. Request a new recovery link and try again.");
      else setSaved(true);
    } catch {
      setMessage(spanish ? "No pudimos cambiar la contraseña. Solicita un enlace nuevo e inténtalo otra vez." : "We could not update your password. Request a new recovery link and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <p className="auth-kicker">{spanish ? "RECUPERACIÓN DE CUENTA" : "ACCOUNT RECOVERY"}</p>
      <h1>{spanish ? "Elige una contraseña nueva" : "Choose a new password"}</h1>
      {saved ? (
        <>
          <p className="auth-message is-success" role="status">{spanish ? "Tu contraseña se actualizó. Ya puedes ingresar." : "Your password has been updated. You can sign in now."}</p>
          <p className="auth-switch"><Link href={`/${locale}/login`}>{spanish ? "Volver a ingresar" : "Back to sign in"}</Link></p>
        </>
      ) : (
        <form className="auth-form-v2" onSubmit={submit}>
          <label className="auth-field"><span>{passwordLabel}</span><input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
          <label className="auth-field"><span>{spanish ? "Confirma la contraseña" : "Confirm password"}</span><input name="confirm_password" type="password" autoComplete="new-password" minLength={8} required /></label>
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? "…" : spanish ? "Guardar contraseña nueva" : "Save new password"}</button>
          {message && <p className="auth-message" role="alert">{message}</p>}
        </form>
      )}
    </>
  );
}
