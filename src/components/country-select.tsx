"use client";

import { useMemo } from "react";
import { countryCodes } from "@/lib/i18n/country-codes";

type CountrySelectProps = {
  locale: string;
  label: string;
  name?: string;
  required?: boolean;
};

export function CountrySelect({ locale, label, name = "country_code", required = true }: CountrySelectProps) {
  const countries = useMemo(() => {
    const displayNames = new Intl.DisplayNames([locale], { type: "region" });
    return countryCodes
      .map((code) => ({ code, name: displayNames.of(code) ?? code }))
      .sort((left, right) => left.name.localeCompare(right.name, locale));
  }, [locale]);

  return (
    <label className="auth-field">
      <span>{label}</span>
      <select name={name} required={required} defaultValue="">
        <option value="" disabled>{locale === "es" ? "Selecciona tu país" : "Select your country"}</option>
        {countries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}
      </select>
    </label>
  );
}
