"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Cargando, Encabezado, Estado, Mensaje, NoCargo, Ola, Una } from "@/components/ui/piezas";
import { formatDayLabel, formatMonth } from "@/lib/lima-time";
import { useAhora, useDatos } from "@/lib/usar-datos";
import { formatTime, soles } from "@/lib/utils";
import { activa, aHora, atiende, clienteDe, estadoDe, finDe, minutos, nombreCompleto, pagoDe, plural, porHora, primerNombre, quienesAtienden, serviciosDe } from "./cita-utils";
import FilaCita from "./FilaCita";
import type { Appointment } from "./types";
import { useAgenda } from "./usar-agenda";

/** Inicio de recepción y administración: qué pasa ahora, qué falta resolver y qué sigue. */
export default function Hoy({ admin }: { admin: boolean }) {
  const { hoy, minuto } = useAhora(() => recargar());
  const agenda = useAgenda(`desde=${hoy}&hasta=${hoy}`, true);
  const dinero = useDatos<{ entroHoy: number; salioHoy: number; ingresosMes: number }>(admin ? "/api/dashboard" : null);
  const { recargar, abrir, colorFor } = agenda;
  const citas = agenda.citas.filter(activa).sort(porHora);

  const atendidas = citas.filter((c) => c.estado === "completada" || pagoDe(c));
  const pendientes = citas.filter((c) => !atendidas.includes(c));
  const enSuHora = (c: Appointment) => minutos(c.hora_inicio) <= minuto && finDe(c) > minuto;
  const ahora = pendientes.filter((c) => c.estado === "en_progreso" || enSuHora(c));
  const sigue = pendientes.filter((c) => !ahora.includes(c) && minutos(c.hora_inicio) > minuto);
  const pasadas = pendientes.filter((c) => !ahora.includes(c) && !sigue.includes(c));

  const resumen = [atendidas.length && plural(atendidas.length, "atendida", "atendidas"), ahora.length && `${ahora.length} en curso`, sigue.length && `${sigue.length} por venir`, pasadas.length && `${pasadas.length} sin cerrar`].filter(Boolean);
  const resolver = [
    ...atendidas.filter((c) => !pagoDe(c)).map((c) => ({ c, titulo: `Falta cobrar a ${clienteDe(c)}`, boton: "Cobrar", href: `/dashboard/caja?cita=${c.id}` })),
    ...pasadas.map((c) => ({ c, titulo: `¿Vino ${clienteDe(c)}?`, boton: "Revisar", vista: undefined })),
    ...[...ahora, ...sigue].filter((c) => !c.id_empleado).map((c) => ({ c, titulo: `${clienteDe(c)} no tiene quién la atienda`, boton: "Asignar", vista: "asignar" as const })),
    ...sigue.filter((c) => c.id_empleado && c.estado === "pendiente").map((c) => ({ c, titulo: `Falta confirmar a ${clienteDe(c)}`, boton: "Confirmar", vista: undefined })),
  ] as { c: Appointment; titulo: string; boton: string; href?: string; vista?: "asignar" }[];
  const mostrar = resolver.slice(0, 6);

  const personas = quienesAtienden(agenda.opciones, citas).filter((p) => p.rol).map((p) => {
    const suyas = pendientes.filter((c) => c.id_empleado === p.id);
    const actual = suyas.find((c) => ahora.includes(c));
    const proxima = suyas.find((c) => minutos(c.hora_inicio) > minuto);
    return { ...p, ocupada: Boolean(actual), texto: actual && finDe(actual) <= minuto ? `Sigue con ${clienteDe(actual)}` : actual ? `Con cita hasta las ${formatTime(aHora(finDe(actual)))}` : proxima ? `Libre hasta las ${formatTime(proxima.hora_inicio)}` : "Libre el resto del día" };
  }).sort((a, b) => Number(a.ocupada) - Number(b.ocupada));

  if (agenda.error && !agenda.citas.length) return <NoCargo titulo="No se pudieron cargar las citas" onRetry={recargar}>{agenda.error}</NoCargo>;

  return <>
    <Encabezado titulo={formatDayLabel(hoy)} sub={agenda.cargando ? "Cargando las citas de hoy" : citas.length ? `${plural(citas.length, "cita", "citas")} hoy${resumen.length ? `: ${new Intl.ListFormat("es").format(resumen as string[])}` : ""}` : "No hay citas para hoy"}>
      <button type="button" className="btn btn-pri" disabled={!agenda.opciones} onClick={() => abrir({ nueva: { fecha: hoy } })}><Plus size={18} strokeWidth={1.6} />Nueva cita</button>
    </Encabezado>
    {agenda.cargando ? <Cargando /> : (
      <div className="flex flex-col gap-8 lg:flex-row lg:flex-wrap lg:items-start lg:gap-10">
        {admin && <section aria-label="Dinero" className="tarjeta flex flex-wrap items-center gap-x-10 gap-y-5 px-6 py-5 max-lg:order-last lg:w-full">
          {([["Entró hoy", dinero.datos?.entroHoy], ["Salió hoy", dinero.datos?.salioHoy], [`Ingresos de ${formatMonth(hoy).split(" ")[0].toLowerCase()}`, dinero.datos?.ingresosMes]] as const).map(([titulo, monto]) => <div key={titulo} className="flex-[1_1_130px]"><p className="chico">{titulo}</p><p className="mt-0.5 text-[22px] font-semibold tabular-nums">{monto === undefined ? (dinero.error ? "Sin datos" : "…") : soles(monto)}</p></div>)}
          <Link href="/dashboard/reportes" className="btn btn-sec max-md:w-full">Ver reportes</Link>
        </section>}
        <div className="flex min-w-0 flex-col gap-8 max-lg:contents lg:flex-[1.7_1_440px]">
          <section aria-labelledby="ahora" className="tarjeta flex flex-col gap-4 overflow-hidden px-4 py-[18px] md:px-7 md:py-6">
            <h2 id="ahora" className="titulo-2">Ahora, {formatTime(aHora(minuto))}</h2>
            <Ola />
            {ahora.length === 0 && <p className="texto !text-base">{sigue[0] ? `Nadie está en atención. La siguiente cita es ${clienteDe(sigue[0])}, a las ${formatTime(sigue[0].hora_inicio)}.` : "Nadie está en atención y no quedan más citas hoy."}</p>}
            {ahora.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-4 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-borde [&:not(:last-child)]:pb-4">
                <Una nombre={atiende(c)} color={colorFor(c.id_empleado)} ancho={40} />
                <button type="button" onClick={() => abrir({ cita: c.id })} className="min-h-11 min-w-0 flex-[1_1_200px] rounded-lg text-left"><span className="block text-lg font-semibold">{clienteDe(c)}</span><span className="texto">{serviciosDe(c)}{c.id_empleado ? ` con ${primerNombre(atiende(c))}` : ", sin asignar"}. {finDe(c) < minuto ? "Debía terminar" : "Termina"} a las {formatTime(aHora(finDe(c)))}</span></button>
                <Estado estado={estadoDe(c)} />
                <Link href={`/dashboard/caja?cita=${c.id}`} className={`btn max-md:w-full ${c.estado === "en_progreso" ? "btn-pri" : "btn-sec"}`}>Cobrar {soles(c.total)}</Link>
              </div>
            ))}
          </section>
          <section aria-labelledby="sigue" className="max-lg:order-2">
            <div className="mb-2.5 flex items-center justify-between gap-3"><h2 id="sigue" className="titulo-2">Lo que sigue hoy</h2><Link href="/dashboard/citas" className="btn btn-link">Ver agenda</Link></div>
            {sigue.length ? <ul className="lista">{sigue.map((c) => <FilaCita key={c.id} cita={c} colorFor={colorFor} onSelect={() => abrir({ cita: c.id })} />)}</ul> : <div className="border-t border-borde"><Mensaje titulo={citas.length ? "No quedan más citas hoy" : "Hoy está libre"}>{citas.length ? "Lo que falte cobrar aparece en «Falta resolver»." : "Cuando agendes una cita para hoy, aparecerá aquí."}</Mensaje></div>}
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-8 max-lg:contents lg:flex-[1_1_300px]">
          {resolver.length > 0 && <section aria-labelledby="pend" className="flex flex-col gap-3 max-lg:order-1">
            <h2 id="pend" className="titulo-2">Falta resolver</h2>
            {mostrar.map(({ c, titulo, boton, href, vista }) => <div key={titulo + c.id} className="flex items-center gap-3 rounded-xl bg-luz-suave py-3 pl-4 pr-3"><div className="min-w-0 flex-1"><p className="text-[15px] font-semibold">{titulo}</p><p className="chico !text-luz-texto">Hoy, {formatTime(c.hora_inicio)}</p></div>{href ? <Link href={href} className="btn btn-sec px-3.5">{boton}</Link> : <button type="button" className="btn btn-sec px-3.5" onClick={() => abrir({ cita: c.id, vista })}>{boton}</button>}</div>)}
            {resolver.length > mostrar.length && <Link href="/dashboard/citas" className="btn btn-link self-start">Ver {resolver.length - mostrar.length} más en la agenda</Link>}
          </section>}
          {personas.length > 0 && <section aria-labelledby="libre" className="max-lg:order-3">
            <h2 id="libre" className="titulo-2 mb-2.5">Quién está libre</h2>
            <ul className="lista">{personas.map((p) => <li key={p.id} className="flex items-center gap-3 py-2.5"><Una nombre={p.nombre} color={colorFor(p.id)} ancho={28} /><div className="min-w-0 flex-1"><p className="text-[15px] font-semibold">{nombreCompleto(p)}</p><p className="chico">{p.texto}</p></div>{!p.ocupada && <button type="button" className="btn btn-link" aria-label={`Agendar con ${nombreCompleto(p)}`} onClick={() => abrir({ nueva: { fecha: hoy, empleado: p.id } })}>Agendar</button>}</li>)}</ul>
          </section>}
        </div>
      </div>
    )}
    {agenda.panel}
  </>;
}
