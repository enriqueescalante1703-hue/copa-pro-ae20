"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDays, LayoutDashboard, LogOut, Shield, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const items = [
  ["/admin", LayoutDashboard],
  ["/admin/torneos", Trophy],
  ["/admin/equipos", Shield],
  ["/admin/partidos", CalendarDays],
] as const;

export function Sidebar({ locale }: { locale: string }) {
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const spanish = locale === "es";
  const labels: Record<string, string> = spanish
    ? { "/admin": "Resumen", "/admin/torneos": "Torneos", "/admin/equipos": "Equipos", "/admin/partidos": "Partidos" }
    : { "/admin": "Overview", "/admin/torneos": "Tournaments", "/admin/equipos": "Teams", "/admin/partidos": "Matches" };

  async function logout() {
    setLoggingOut(true);
    await createClient().auth.signOut();
    window.location.assign(`/${locale}/login`);
  }

  return <aside className="sidebar">
    <Link href={`/${locale}`} className="brand"><span className="brand-mark">CP</span><div><b>COPA PRO</b><small>BY AE20</small></div></Link>
    <nav>{items.map(([path, Icon]) => {
      const href = `/${locale}${path}`;
      const active = pathname === href || (path !== "/admin" && pathname.startsWith(`${href}/`));
      return <Link key={path} href={href} className={active ? "nav-item active" : "nav-item"}><Icon size={18} /><span>{labels[path]}</span></Link>;
    })}</nav>
    <button className="nav-item logout" type="button" onClick={logout} disabled={loggingOut}><LogOut size={18} /><span>{loggingOut ? spanish ? "Saliendo…" : "Signing out…" : spanish ? "Salir" : "Sign out"}</span></button>
  </aside>;
}
