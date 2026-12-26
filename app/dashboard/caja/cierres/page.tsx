"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { CajaDia, Cierre } from "@/components/caja/tipos";
import { Cargando, Encabezado, Mensaje, NoCargo } from "@/components/ui/piezas";
import { addDaysKey, formatShortDay, limaTodayKey } from "@/lib/lima-time";
import { useDatos } from "@/lib/usar-datos";
import { cn, soles } from "@/lib/utils";

const efectivo = ({ diferencia: d }: Cierre) => (d === null ? "No se contó" : Math.abs(Number(d)) < 0.01 ? "Cuadra" : `${Number(d) < 0 ? "Faltan" : "Sobran"} ${soles(Math.abs(Number(d)))}`);
const enlace = (c: Cierre) => `/dashboard/caja?fecha=${c.fecha}&cierre=1`;

export default function CierresPage() {
  const hoy = limaTodayKey();
  const { datos, error, cargando, recargar } = useDatos<CajaDia>(`/api/caja?desde=${addDaysKey(hoy, -29)}&hasta=${hoy}&soloCierres=1`);
  const lista = datos?.cierres || [];
  return <>
    <div><Link href="/dashboard/caja" className="btn btn-link -ml-1"><ChevronLeft aria-hidden="true" size={16} />Caja de hoy</Link></div>
    <Encabezado titulo="Cierres anteriores" sub="Últimos 30 días" />
    {cargando ? <Cargando /> : !datos ? <NoCargo titulo="No se pudieron cargar los cierres" onRetry={recargar}>{error}</NoCargo> : lista.length === 0 ? <div className="tarjeta"><Mensaje titulo="Aún no hay cierres">Cuando cierres la caja de un día, quedará guardado aquí.</Mensaje></div> : <>
      <div className="tarjeta hidden overflow-x-auto md:block"><table className="tabla"><thead><tr><th scope="col">Día</th>{["Entró", "Salió", "Quedó"].map((x) => <th key={x} scope="col" className="!text-right">{x}</th>)}<th scope="col">Efectivo</th></tr></thead>
        <tbody>{lista.map((c) => <tr key={c.id}><th scope="row"><Link href={enlace(c)} className="flex min-h-[52px] items-center font-semibold underline-offset-4 hover:underline">{formatShortDay(c.fecha)}</Link></th>{[c.total_ingresos, c.total_egresos, c.balance].map((n, i) => <td key={i} className="!text-right tabular-nums">{soles(n)}</td>)}<td className={cn(Number(c.diferencia) < 0 && "font-semibold text-vino")}>{efectivo(c)}</td></tr>)}</tbody></table></div>
      <ul className="lista md:hidden">{lista.map((c) => <li key={c.id}><Link href={enlace(c)} className="flex items-center gap-3 py-3.5 no-underline"><span className="flex-1"><span className="block text-base font-semibold">{formatShortDay(c.fecha)}</span><span className={cn("chico", Number(c.diferencia) < 0 && "font-semibold !text-vino")}>{efectivo(c)}</span></span><span className="font-semibold tabular-nums">{soles(c.balance)}</span><ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} /></Link></li>)}</ul>
    </>}
  </>;
}
