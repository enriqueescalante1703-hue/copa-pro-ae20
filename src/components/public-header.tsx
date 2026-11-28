import Link from "next/link";
import { Radio, ArrowRight, Menu } from "lucide-react";

type PublicHeaderProps = {
  locale: string;
  brand: string;
  tagline: string;
  labels: {
    live: string;
    calendar: string;
    tournaments: string;
    following: string;
    signIn: string;
    createTournament: string;
  };
};

export function PublicHeader({ locale, brand, tagline, labels }: PublicHeaderProps) {
  const otherLocale = locale === "es" ? "en" : "es";
  const followingPath = locale === "es" ? "seguidos" : "following";

  return (
    <header className="home-header">
      <Link href={`/${locale}`} className="home-brand" aria-label={brand}>
        <span className="home-brand-mark">CP</span>
        <span>
          <strong>{brand}</strong>
          <small>{tagline}</small>
        </span>
      </Link>

      <nav className="home-nav" aria-label={locale === "es" ? "Principal" : "Main"}>
        <Link href={`/${locale}/portal/resultados`}><Radio size={16} />{labels.live}</Link>
        <Link href={`/${locale}/portal/calendario`}>{labels.calendar}</Link>
        <Link href={`/${locale}/portal`}>{labels.tournaments}</Link>
        <Link href={`/${locale}/${followingPath}`}>{labels.following}</Link>
      </nav>

      <div className="home-header-actions">
        <Link className="locale-switch" href={`/${otherLocale}`} lang={otherLocale}>
          {otherLocale.toUpperCase()}
        </Link>
        <Link className="signin-link" href={`/${locale}/login`}>{labels.signIn}</Link>
        <Link className="home-create-link" href={`/${locale}/registro`}>
          {labels.createTournament}<ArrowRight size={16} />
        </Link>
      </div>

      <details className="mobile-home-menu">
        <summary aria-label={locale === "es" ? "Abrir navegación" : "Open navigation"}><Menu size={19} /></summary>
        <nav aria-label={locale === "es" ? "Principal" : "Main"}>
          <Link href={`/${locale}/portal/resultados`}><Radio size={15} />{labels.live}</Link>
          <Link href={`/${locale}/portal/calendario`}>{labels.calendar}</Link>
          <Link href={`/${locale}/portal`}>{labels.tournaments}</Link>
          <Link href={`/${locale}/${followingPath}`}>{labels.following}</Link>
        </nav>
      </details>
    </header>
  );
}
