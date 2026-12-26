"use client";

import { Cake, ChevronLeft, Mail, MessageCircle, Pencil, Phone, Plus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { atiende, estadoDe, horarioDe, nombreCompleto, pagoDe, plural, porHora, primerNombre, serviciosDe } from "@/components/calendar/cita-utils";
import ClienteForm, { type ClienteCompleto } from "@/components/calendar/ClienteForm";
import { useAgenda } from "@/components/calendar/usar-agenda";
import { avisar, Aviso, Cargando, Encabezado, Estado, Mensaje, NoCargo, Una } from "@/components/ui/piezas";
import { Dialogo } from "@/components/ui/ventanas";
import { formatDayLabel, formatMonth, formatShortDay, limaDateKey, limaTodayKey } from "@/lib/lima-time";
import { pedir, useDatos, useGuardar } from "@/lib/usar-datos";
import { soles, whatsapp } from "@/lib/utils";

function Dato({ icono: Icono, titulo, children }: { icono: LucideIcon; titulo: string; children: React.ReactNode }) {
  return <div className="flex items-start gap-3.5"><Icono aria-hidden="true" size={20} strokeWidth={1.6} className="mt-0.5 flex-none text-tinta-suave" /><div className="min-w-0"><p className="chico">{titulo}</p><p className="text-base [overflow-wrap:anywhere]">{children}</p></div></div>;
}

export default function FichaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const ficha = useDatos<{ data: ClienteCompleto }>(`/api/clientes/${id}`);
  const agenda = useAgenda(`cliente=${id}`, true);
  const [ventana, setVentana] = useState<"editar" | "eliminar" | null>(null);
  const { ocupado, error, setError, guardar } = useGuardar();
  const cliente = ficha.datos?.data;
  const volver = <div><Link href="/dashboard/clientes" className="btn btn-link -ml-1"><ChevronLeft aria-hidden="true" size={16} />Clientes</Link></div>;

  if (ficha.cargando) return <>{volver}<Cargando /></>;
  if (!cliente) return <>{volver}<NoCargo titulo="No se pudo abrir la ficha" onRetry={ficha.recargar}>{ficha.error}</NoCargo></>;

  const nombre = nombreCompleto(cliente), hoy = limaTodayKey(), chat = whatsapp(cliente.telefono);
  const porVenir = agenda.citas.filter((c) => c.fecha >= hoy && !pagoDe(c) && !["cancelada", "completada"].includes(c.estado)).sort(porHora);
  const visitas = agenda.citas.filter((c) => !porVenir.includes(c)).sort((a, b) => porHora(b, a));
  const cobradas = visitas.filter(pagoDe);
  const suma = cobradas.reduce((t, c) => t + Number(pagoDe(c)!.total), 0);
  const desde = (cliente as { created_at?: string }).created_at;
  const conCitas = agenda.citas.length;

  return <>
    {volver}
    <Encabezado titulo={nombre} sub={desde && `En tu lista desde ${formatMonth(limaDateKey(desde)).toLowerCase()}`}>
      <button type="button" className="btn btn-pri" disabled={!agenda.opciones} onClick={() => agenda.abrir({ nueva: { cliente } })}><Plus size={18} strokeWidth={1.6} />Agendar cita</button>
    </Encabezado>
    {porVenir.map((c) => <section key={c.id} className="tarjeta flex flex-wrap items-center gap-3.5 px-5 py-[18px]"><Una nombre={atiende(c)} color={agenda.colorFor(c.id_empleado)} /><div className="min-w-0 flex-[1_1_200px]"><p className="font-semibold">{serviciosDe(c)}{c.id_empleado ? ` con ${primerNombre(atiende(c))}` : ""}</p><p className="chico">{c.fecha === hoy ? "Hoy" : formatDayLabel(c.fecha)}, {horarioDe(c)}</p></div><Estado estado={c.estado} /><button type="button" className="btn btn-sec max-md:w-full" onClick={() => agenda.abrir({ cita: c.id })}>Ver cita</button></section>)}
    <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
      <section aria-label="Datos" className="flex flex-col gap-[18px] lg:flex-[1_1_260px]">
        <Dato icono={Phone} titulo="Teléfono">{cliente.telefono || "Sin teléfono"}</Dato>
        <Dato icono={Mail} titulo="Correo">{cliente.email || "Sin correo"}</Dato>
        <Dato icono={Cake} titulo="Cumpleaños">{cliente.fecha_nacimiento ? formatDayLabel(cliente.fecha_nacimiento).split(" ").slice(1).join(" ") : "Sin fecha"}</Dato>
        <div className="flex flex-wrap gap-2.5">
          {chat && <a href={chat} target="_blank" rel="noreferrer" className="btn btn-sec"><MessageCircle size={18} strokeWidth={1.6} />WhatsApp</a>}
          <button type="button" className="btn btn-sec" onClick={() => setVentana("editar")}><Pencil size={16} strokeWidth={1.6} />Editar datos</button>
        </div>
      </section>
      <section className="min-w-0 lg:flex-[2.4_1_480px]">
        <h2 className="titulo-2">Visitas</h2>
        {agenda.cargando ? <Cargando filas={3} /> : agenda.error ? <NoCargo titulo="No se pudieron cargar sus visitas" onRetry={agenda.recargar} /> : visitas.length === 0 ? <div className="tarjeta mt-3"><Mensaje titulo="Aún no tiene visitas">Cuando se cobre su primera cita, aparecerá aquí.</Mensaje></div> : <>
          <p className="texto mb-3 mt-1">{plural(cobradas.length, "visita cobrada", "visitas cobradas")}, {soles(suma)} en total</p>
          <ul className="tarjeta m-0 list-none px-4 md:px-5">{visitas.map((c) => { const pago = pagoDe(c); return <li key={c.id} className="border-t border-borde first:border-t-0"><button type="button" onClick={() => agenda.abrir({ cita: c.id })} className="flex min-h-14 w-full items-center gap-4 py-3 text-left"><span className="min-w-0 flex-1"><span className="block font-semibold">{serviciosDe(c)}</span><span className="chico">{formatShortDay(c.fecha)}{c.id_empleado ? `, con ${primerNombre(atiende(c))}` : ""}</span></span>{pago ? <span className="font-medium tabular-nums">{soles(pago.total)}</span> : <Estado estado={estadoDe(c)} />}</button></li>; })}</ul>
        </>}
      </section>
    </div>
    {agenda.panel}
    {ventana === "editar" && <ClienteForm cliente={cliente} onClose={() => setVentana(null)} onSaved={() => { setVentana(null); avisar("Datos guardados"); void ficha.recargar(); agenda.recargar(); }} onEliminar={() => { setError(""); setVentana("eliminar"); }} />}
    {ventana === "eliminar" && (conCitas
      ? <Dialogo titulo={`No se puede eliminar a ${cliente.nombre}`} volver="Volver a la ficha" onClose={() => setVentana(null)}><p>Tiene {plural(conCitas, "cita registrada", "citas registradas")}. Si se elimina, se borrarían también y la caja perdería el detalle de esos pagos. Puedes corregir sus datos cuando quieras.</p></Dialogo>
      : <Dialogo titulo={`¿Eliminar a ${nombre}?`} volver="Mantener cliente" confirmar="Eliminar cliente" ocupado={ocupado} onClose={() => setVentana(null)} onConfirm={() => guardar(async () => { await pedir(`/api/clientes/${id}`, "DELETE"); avisar(`${nombre} ya no está en la lista`); router.push("/dashboard/clientes"); })}><p>Se borrarán su nombre, teléfono y correo, y no se podrán recuperar. No tiene citas.</p>{error && <Aviso tipo="mal" titulo="No se eliminó">{error}</Aviso>}</Dialogo>)}
  </>;
}
