"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CountrySelect } from "@/components/country-select";
import { createClient } from "@/lib/supabase/client";

type CountryCopy = {
  firstName: string;
  lastName: string;
  country: string;
  countryHelp: string;
  completeCountryAction: string;
  completeCountryError: string;
};

export function CountryCompletionForm({
  locale,
  nextPath,
  firstName,
  lastName,
  copy,
}: {
  locale: string;
  nextPath: string;
  firstName: string;
  lastName: string;
  copy: CountryCopy;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const first = String(form.get("first_name") ?? "").trim();
    const last = String(form.get("last_name") ?? "").trim();
    const countryCode = String(form.get("country_code") ?? "");

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        data: { first_name: first, last_name: last, full_name: `${first} ${last}`, country_code: countryCode, locale },
      });
      if (updateError) {
        setError(copy.completeCountryError);
      } else {
        const response = await fetch(`/${locale}/auth/profile`, { method: "POST" });
        if (!response.ok) setError(copy.completeCountryError);
        else router.replace(nextPath);
      }
    } catch {
      setError(copy.completeCountryError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="auth-form-v2" onSubmit={submit}>
      <label className="auth-field"><span>{copy.firstName}</span><input name="first_name" autoComplete="given-name" defaultValue={firstName} required minLength={2} /></label>
      <label className="auth-field"><span>{copy.lastName}</span><input name="last_name" autoComplete="family-name" defaultValue={lastName} required minLength={2} /></label>
      <CountrySelect locale={locale} label={copy.country} />
      <p className="auth-help">{copy.countryHelp}</p>
      <button className="auth-submit" type="submit" disabled={loading}>{loading ? "…" : copy.completeCountryAction}</button>
      {error && <p className="auth-message" role="alert">{error}</p>}
    </form>
  );
}
