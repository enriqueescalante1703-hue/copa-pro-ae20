import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  locale: string;
  brand: string;
  tagline: string;
  children: ReactNode;
};

export function AuthShell({ locale, brand, tagline, children }: AuthShellProps) {
  const otherLocale = locale === "es" ? "en" : "es";

  return (
    <main className="auth-screen">
      <header className="auth-header">
        <Link href={`/${locale}`} className="home-brand">
          <span className="home-brand-mark">CP</span>
          <span><strong>{brand}</strong><small>{tagline}</small></span>
        </Link>
        <Link className="locale-switch" href={`/${otherLocale}`} lang={otherLocale}>{otherLocale.toUpperCase()}</Link>
      </header>
      <section className="auth-card-v2">{children}</section>
    </main>
  );
}
