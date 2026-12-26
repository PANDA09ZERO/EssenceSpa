"use client";

import Link from "next/link";
import { ChevronRight, ExternalLink, LogOut } from "lucide-react";
import { BotonInstalar } from "@/components/layout/InstallSystem";
import { nombreSeccion, seccionesDe } from "@/components/layout/navegacion";
import { useSupabase } from "@/components/layout/SupabaseProvider";
import { Encabezado, Una } from "@/components/ui/piezas";
import { NOMBRE_ROL } from "@/lib/roles";

const fila = "flex min-h-[60px] items-center gap-3.5 text-[17px] text-tinta no-underline";

export default function MasPage() {
  const { user, signOut } = useSupabase();
  if (!user) return null;
  const secciones = seccionesDe(user.role);
  return <>
    <Encabezado titulo={secciones.length > 4 ? "Más" : "Tu cuenta"} />
    <ul className="lista">
      {secciones.slice(secciones.length > 4 ? 4 : secciones.length).map((s) => <li key={s.href}><Link href={s.href} className={fila}><s.icono aria-hidden="true" size={22} strokeWidth={1.6} /><span className="flex-1">{nombreSeccion(s, user.role)}</span><ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} /></Link></li>)}
      <li className="empty:hidden"><BotonInstalar size={22} className={`${fila} w-full`} /></li>
      <li><a href="/" target="_blank" rel="noreferrer" className={fila}><ExternalLink aria-hidden="true" size={22} strokeWidth={1.6} /><span className="flex-1">Ver página pública</span><ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} /></a></li>
    </ul>
    <section className="tarjeta flex flex-col gap-4 p-4">
      <div className="flex items-center gap-4"><Una nombre={user.name} ancho={44} /><div className="min-w-0"><p className="truncate text-lg font-semibold">{user.name}</p><p className="texto">{NOMBRE_ROL[user.role]}</p></div></div>
      <button type="button" className="btn btn-sec" onClick={() => void signOut()}><LogOut size={18} strokeWidth={1.6} />Cerrar sesión</button>
    </section>
  </>;
}
