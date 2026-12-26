"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, LogOut, Menu } from "lucide-react";
import { AvisoFlotante, Mensaje, Una } from "@/components/ui/piezas";
import { NOMBRE_ROL } from "@/lib/roles";
import { cn } from "@/lib/utils";
import InstallSystem, { BotonInstalar } from "./InstallSystem";
import Logo from "./Logo";
import { enSeccion, nombreSeccion, SECCIONES, seccionesDe } from "./navegacion";
import { useSupabase } from "./SupabaseProvider";

export default function Shell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useSupabase();
  const ruta = usePathname();
  if (!user) return null;
  const secciones = seccionesDe(user.role);
  const seccion = SECCIONES.find((s) => enSeccion(ruta, s.href));
  const permitida = !seccion || seccion.roles.includes(user.role);
  const abajo = secciones.length > 4 ? secciones.slice(0, 4) : secciones;
  const enMas = ruta === "/dashboard/mas" || (seccion && !abajo.includes(seccion));

  const itemMovil = (href: string, Icono: typeof Menu, nombre: string, activo: boolean) => (
    <Link key={href} href={href} aria-current={activo ? "page" : undefined} className={cn("flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[10px] text-xs no-underline", activo ? "bg-oliva-suave font-semibold text-oliva" : "font-medium text-tinta-suave")}>
      <Icono aria-hidden="true" size={22} strokeWidth={1.6} />{nombre}
    </Link>
  );

  return (
    <div className="min-h-dvh bg-papel lg:pl-[232px]">
      <a href="#contenido" className="btn btn-pri fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">Ir al contenido</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col gap-7 overflow-y-auto border-r border-borde bg-hoja px-4 pb-5 pt-7 lg:flex">
        <Link href="/dashboard" className="flex min-h-11 items-center px-3"><Logo /></Link>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {secciones.map((s, i) => {
            const activo = enSeccion(ruta, s.href);
            return <div key={s.href} className="contents">
              {i === 4 && <span className="mx-3 my-3 h-px bg-borde" />}
              <Link href={s.href} aria-current={activo ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[15px] no-underline transition-colors duration-150", activo ? "bg-oliva-suave font-semibold text-oliva" : "font-medium text-tinta hover:bg-papel")}><s.icono aria-hidden="true" size={20} strokeWidth={1.6} />{nombreSeccion(s, user.role)}</Link>
            </div>;
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-2">
          <BotonInstalar size={18} className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm text-tinta-suave hover:bg-papel" />
          <a href="/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm text-tinta-suave no-underline hover:bg-papel"><ExternalLink aria-hidden="true" size={18} strokeWidth={1.6} />Ver página pública</a>
          <div className="flex items-center gap-3 border-t border-borde pl-3 pt-3">
            <Una nombre={user.name} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{user.name}</p><p className="chico">{NOMBRE_ROL[user.role]}</p></div>
            <button type="button" onClick={() => void signOut()} aria-label="Cerrar sesión" title="Cerrar sesión" className="btn-icono"><LogOut size={18} strokeWidth={1.6} /></button>
          </div>
        </div>
      </aside>

      <header className="flex items-center justify-between border-b border-borde bg-hoja px-4 py-2 lg:hidden">
        <Link href="/dashboard" className="flex min-h-11 items-center"><Logo className="w-[124px]" /></Link>
        <Link href="/dashboard/mas" aria-label={`Tu cuenta, ${user.name}`} className="flex min-h-11 min-w-11 items-center justify-center"><Una nombre={user.name} /></Link>
      </header>

      <main id="contenido" className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 pb-[calc(108px+env(safe-area-inset-bottom))] pt-5 md:gap-7 md:px-10 lg:pb-12 lg:pt-9">
        {permitida
          ? <><div className="empty:hidden"><InstallSystem /></div>{children}</>
          : <Mensaje titulo={`Tu acceso no incluye ${seccion!.nombre.toLowerCase()}`} accion={<Link href="/dashboard" className="btn btn-pri">Volver al inicio</Link>}>Pide a administración que cambie tu acceso si lo necesitas.</Mensaje>}
      </main>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 flex gap-1 border-t border-borde bg-hoja p-2 pb-[calc(8px+env(safe-area-inset-bottom))] lg:hidden">
        {abajo.map((s) => itemMovil(s.href, s.icono, nombreSeccion(s, user.role), enSeccion(ruta, s.href)))}
        {secciones.length > 4 && itemMovil("/dashboard/mas", Menu, "Más", Boolean(enMas))}
      </nav>
      <AvisoFlotante />
    </div>
  );
}
