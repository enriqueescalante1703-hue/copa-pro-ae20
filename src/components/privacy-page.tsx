import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/public-header";
import { getDictionary, isLocale } from "@/app/[locale]/dictionaries";

export function PrivacyPage({ locale }: { locale: string }) {
  if (!isLocale(locale)) notFound();
  const spanish = locale === "es";
  const copy = getDictionary(locale);
  const sections = spanish ? [
    { title: "Explorar sin cuenta", text: "Puedes consultar torneos y seguirlos sin registrarte. Esa lista se guarda en el almacenamiento local de este navegador y no se identifica por tu dirección IP." },
    { title: "Datos de cuenta", text: "Si abres una cuenta, guardamos correo, nombre, apellido, país e idioma para iniciar sesión, organizar equipos y mostrar horarios. También puedes entrar con Google." },
    { title: "País y horarios", text: "La aplicación infiere la zona horaria a partir del país que indicas y, si el alojamiento la ofrece, la zona detectada para la solicitud. COPA PRO no guarda la dirección IP en tu perfil." },
    { title: "Equipos y plantillas", text: "El plantel base del club es privado. El organizador crea una plantilla separada por torneo. Las listas de jugadores solo se publican cuando el organizador habilita su publicación; las fotos requieren una autorización aparte." },
    { title: "Menores", text: "El sistema evita pedir fecha de nacimiento, documento, teléfono o datos de salud de jugadores. El organizador debe publicar nombres y fotos solo cuando tenga autorización apropiada." },
    { title: "Quién puede ver la información", text: "Los datos de un torneo privado se limitan a su organizador. Los torneos públicos pueden mostrar calendario, equipos, marcadores y estadísticas. El organizador controla la publicación de rosters y fotos." },
  ] : [
    { title: "Browse without an account", text: "You can explore tournaments and follow them without registering. That list stays in this browser's local storage and is not identified by your IP address." },
    { title: "Account data", text: "If you create an account, we store your email, first name, last name, country and language for sign-in, team management and schedules. Google sign-in is also available." },
    { title: "Country and time", text: "The app infers a timezone from the country you provide and, when the hosting platform supplies it, the timezone detected for the request. COPA PRO does not store your IP address in your profile." },
    { title: "Teams and rosters", text: "A club's base roster is private. The organizer creates a separate roster for each tournament. Player lists are public only when the organizer enables them; player photos require a separate setting." },
    { title: "Children", text: "The system avoids asking for a player's date of birth, ID, phone number or health data. Organizers should publish names and photos only when they have appropriate authorization." },
    { title: "Who can see information", text: "Private tournament data is limited to its organizer. Public tournaments may show schedules, teams, scores and statistics. The organizer controls whether rosters and photos are published." },
  ];

  return <main className="public-home privacy-page">
    <PublicHeader locale={locale} brand={copy.brand} tagline={copy.tagline} labels={copy.nav} />
    <div className="privacy-content">
      <Link href={`/${locale}`} className="detail-back"><ArrowLeft size={15} />{spanish ? "Inicio" : "Home"}</Link>
      <header className="privacy-heading"><span><LockKeyhole size={16} />{spanish ? "PRIVACIDAD POR DISEÑO" : "PRIVACY BY DESIGN"}</span><h1>{spanish ? "Tus datos, con contexto." : "Your data, with context."}</h1><p>{spanish ? "Este resumen explica las decisiones de privacidad de COPA PRO." : "This summary explains COPA PRO's privacy choices."}</p></header>
      <div className="privacy-sections">{sections.map((section, index) => <section key={section.title}><span>{String(index + 1).padStart(2, "0")}</span><div><h2>{section.title}</h2><p>{section.text}</p></div></section>)}</div>
      <p className="privacy-note">{spanish ? "Los proveedores de alojamiento y autenticación pueden procesar registros técnicos conforme a sus propias políticas. Este resumen describe los datos de producto que COPA PRO guarda." : "Hosting and authentication providers may process technical logs under their own policies. This summary describes product data COPA PRO stores."}</p>
    </div>
  </main>;
}
