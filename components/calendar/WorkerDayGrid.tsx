"use client";

import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { IconoEstado, nombreEstado, Ola, Una } from "@/components/ui/piezas";
import { cn, formatTime } from "@/lib/utils";
import type { CitaInicial } from "./AppointmentForm";
import { activa, aHora, clienteDe, cruce, estadoDe, finDe, horarioDe, minutos, nombreCompleto, plural, porHora, quienesAtienden, rango, serviciosDe } from "./cita-utils";
import type { Appointment, Opciones } from "./types";
import type { WorkerColorFn } from "./worker-colors";

const PX = 1.45; // píxeles por minuto
const APERTURA = 9 * 60, CIERRE = 19 * 60, MADRUGADA = 7 * 60;

interface Props {
  citas: Appointment[]; opciones: Opciones | null; colorFor: WorkerColorFn;
  /** Minuto actual si se mira el día de hoy; null en otros días. */
  ahora: number | null; pasado: boolean;
  onSelect: (cita: Appointment) => void; onNueva: (inicial: CitaInicial) => void;
}

/** Reparte en carriles las citas que se cruzan (pasa con las que aún no tienen a nadie). */
function carriles(citas: Appointment[]) {
  const puestas: { cita: Appointment; carril: number; fin: number; grupo: number }[] = [];
  const anchos: number[] = [];
  let finGrupo = -1;
  for (const cita of citas) {
    const inicio = minutos(cita.hora_inicio), fin = finDe(cita);
    if (inicio >= finGrupo) { anchos.push(0); finGrupo = fin; } else finGrupo = Math.max(finGrupo, fin);
    const grupo = anchos.length - 1;
    let carril = 0;
    while (puestas.some((p) => p.grupo === grupo && p.carril === carril && p.fin > inicio)) carril += 1;
    anchos[grupo] = Math.max(anchos[grupo], carril + 1);
    puestas.push({ cita, carril, fin, grupo });
  }
  return puestas.map((p) => ({ ...p, de: anchos[p.grupo] }));
}

export default function WorkerDayGrid(props: Props) {
  const { citas, colorFor, onSelect } = props;
  const vigentes = citas.filter(activa).sort(porHora);
  // Una hora de madrugada casi siempre es un error de «a. m.» por «p. m.»: se avisa en vez de estirar la agenda.
  const raras = vigentes.filter((c) => minutos(c.hora_inicio) < MADRUGADA);
  const canceladas = citas.filter((c) => !activa(c)).sort(porHora);
  const visibles = vigentes.filter((c) => !raras.includes(c));
  const otras = (titulo: string, lista: Appointment[]) => lista.length > 0 && (
    <section><h2 className="mb-1 font-texto text-base font-semibold">{titulo}</h2><ul className="lista">{lista.map((c) => <li key={c.id}><button type="button" onClick={() => onSelect(c)} className="flex min-h-12 w-full items-center gap-3 text-left text-[15px]"><span className="w-20 flex-none tabular-nums">{formatTime(c.hora_inicio)}</span><span className="min-w-0 flex-1">{clienteDe(c)}, {serviciosDe(c).toLocaleLowerCase("es")}</span><ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} className="flex-none" /></button></li>)}</ul></section>
  );
  return <>
    {raras.length > 0 && <div className="rounded-xl bg-luz-suave px-4 py-3 text-luz-texto">{otras("Revisa la hora de estas citas, están de madrugada", raras)}</div>}
    <div className="hidden md:block"><Rejilla {...props} citas={visibles} /></div>
    <div className="md:hidden"><Lista {...props} citas={visibles} colorFor={colorFor} /></div>
    {otras("Canceladas", canceladas)}
  </>;
}

function Rejilla({ citas, opciones, colorFor, ahora, pasado, onSelect, onNueva }: Props) {
  const desde = Math.floor(Math.min(APERTURA, ...citas.map((c) => minutos(c.hora_inicio))) / 60) * 60;
  const hasta = Math.ceil(Math.max(CIERRE, ...citas.map(finDe)) / 60) * 60;
  const alto = (hasta - desde) * PX;
  const y = (m: number) => (m - desde) * PX;
  const personas = quienesAtienden(opciones, citas);
  // Si la lista del equipo no cargó, las columnas salen de las propias citas.
  const columnas = personas.length ? personas.map((p) => ({ id: p.id as string | null, nombre: nombreCompleto(p) }))
    : [...new Map(citas.filter((c) => c.id_empleado).map((c) => [c.id_empleado, { id: c.id_empleado, nombre: nombreCompleto(c.empleados) }])).values()];
  if (citas.some((c) => !c.id_empleado)) columnas.push({ id: null, nombre: "Sin asignar" });
  const horas = Array.from({ length: (hasta - desde) / 60 }, (_, i) => desde + i * 60);
  const nota = (id: string | null, propias: Appointment[]) => {
    if (!id) return plural(propias.length, "cita por asignar", "citas por asignar");
    if (ahora === null) return propias.length ? plural(propias.length, "cita", "citas") : "Sin citas";
    const actual = propias.find((c) => minutos(c.hora_inicio) <= ahora && finDe(c) > ahora);
    if (actual) return `Con cita hasta las ${formatTime(aHora(finDe(actual)))}`;
    const proxima = propias.find((c) => minutos(c.hora_inicio) > ahora);
    return proxima ? `Libre hasta las ${formatTime(proxima.hora_inicio)}` : "Libre el resto del día";
  };
  return (
    <div className="tarjeta overflow-x-auto" role="region" aria-label="Agenda del día por persona" tabIndex={0}>
      <div style={{ minWidth: 72 + columnas.length * 160 }}>
        <div className="flex border-b border-borde pl-[72px]">
          {columnas.map((col) => <div key={col.id || "x"} className="flex min-w-[160px] flex-1 items-center gap-2.5 border-l border-borde px-3 py-3.5"><Una nombre={col.id ? col.nombre : null} color={colorFor(col.id)} ancho={28} /><div className="min-w-0"><h2 className="truncate font-texto text-[15px] font-semibold">{col.nombre}</h2><p className={cn("chico", !col.id && "font-medium !text-vino")}>{nota(col.id, citas.filter((c) => c.id_empleado === col.id))}</p></div></div>)}
        </div>
        <div className="relative flex pt-3">
          <div className="relative w-[72px] flex-none" style={{ height: alto }}>{horas.map((h) => <span key={h} className="chico absolute right-3 -translate-y-1/2 tabular-nums" style={{ top: y(h) }}>{formatTime(aHora(h)).replace(":00", "")}</span>)}</div>
          {columnas.map((col) => {
            const propias = citas.filter((c) => c.id_empleado === col.id);
            return (
              <div key={col.id || "x"} className="relative min-w-[160px] flex-1 border-l border-borde" style={{ height: alto }}>
                {col.id && !pasado && horas.filter((h) => (ahora === null || h >= ahora) && !cruce(citas, col.id!, h, h + 60)).map((h) => (
                  <button key={h} type="button" onClick={() => onNueva({ empleado: col.id!, hora: aHora(h) })} aria-label={`Agendar con ${col.nombre} a las ${formatTime(aHora(h))}`} className="absolute inset-x-1.5 flex items-center justify-center rounded-[10px] border border-dashed border-transparent text-tinta-suave opacity-50 transition-[opacity,border-color] duration-150 hover:border-borde-campo hover:opacity-100 focus-visible:opacity-100" style={{ top: y(h) + 4, height: 60 * PX - 8 }}><Plus aria-hidden="true" size={16} /></button>
                ))}
                {carriles(propias).map(({ cita, carril, de }) => {
                  const inicio = minutos(cita.hora_inicio), largo = Math.max(finDe(cita) - inicio, 20);
                  const color = colorFor(cita.id_empleado);
                  return (
                    <button key={cita.id} type="button" onClick={() => onSelect(cita)} aria-label={`${clienteDe(cita)}, ${serviciosDe(cita)}, ${horarioDe(cita)}, ${nombreEstado(estadoDe(cita))}`}
                      className={cn("absolute flex flex-col gap-px overflow-hidden rounded-[10px] border px-2.5 text-left text-[13px] leading-[1.35] transition-[filter] duration-150 hover:brightness-95", largo < 60 ? "py-1" : "py-2")}
                      style={{ top: y(inicio) + 2, height: largo * PX - 4, left: `calc(${(carril / de) * 100}% + 6px)`, width: `calc(${100 / de}% - ${carril === de - 1 ? 12 : 8}px)`, background: color.soft, borderColor: cita.id_empleado ? color.solid : "#A7A594" }}>
                      <span className="flex w-full items-center gap-1.5 text-sm font-semibold"><span className="min-w-0 flex-1 truncate">{clienteDe(cita)}</span><IconoEstado estado={estadoDe(cita)} /></span>
                      <span className="w-full truncate">{serviciosDe(cita)}</span>
                      {largo >= 60 && <span className="w-full truncate tabular-nums">{horarioDe(cita)}</span>}
                      {cita.estado === "en_progreso" && largo >= 80 && <span className="mt-auto font-semibold text-luz-texto">En atención</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
          {ahora !== null && ahora >= desde && ahora <= hasta && <div className="pointer-events-none absolute inset-x-0 flex -translate-y-1/2 items-center" style={{ top: 12 + y(ahora) }}><Reloj minuto={ahora} /><div className="flex-1 opacity-90"><Ola /></div></div>}
        </div>
      </div>
    </div>
  );
}

const Reloj = ({ minuto }: { minuto: number }) => <span className="w-[68px] flex-none rounded-lg bg-luz py-0.5 text-center text-[13px] font-semibold tabular-nums">{formatTime(aHora(minuto)).replace(/\u00a0.*/, "")}</span>;

function Lista({ citas, opciones, colorFor, ahora, pasado, onSelect, onNueva }: Props) {
  const [quien, setQuien] = useState("");
  const personas = quienesAtienden(opciones, citas);
  const sinAsignar = citas.some((c) => !c.id_empleado);
  const lista = citas.filter((c) => !quien || (quien === "x" ? !c.id_empleado : c.id_empleado === quien));
  const nombre = personas.find((p) => p.id === quien)?.nombre;

  // Citas, huecos libres de una hora o más y la línea de «ahora», en orden.
  const filas: { orden: number; nodo: React.ReactNode }[] = lista.map((cita) => ({ orden: minutos(cita.hora_inicio), nodo: (
    <li key={cita.id} className="flex gap-3 py-1.5">
      <span className="w-[68px] flex-none pt-3 text-sm font-semibold tabular-nums">{formatTime(cita.hora_inicio)}</span>
      <button type="button" onClick={() => onSelect(cita)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border p-3 text-left" style={{ background: colorFor(cita.id_empleado).soft, borderColor: cita.id_empleado ? colorFor(cita.id_empleado).solid : "#A7A594" }}>
        <Una nombre={nombreCompleto(cita.empleados)} color={colorFor(cita.id_empleado)} ancho={28} />
        <span className="min-w-0 flex-1"><span className="block font-semibold [overflow-wrap:anywhere]">{clienteDe(cita)}</span><span className="block text-sm">{serviciosDe(cita)}, {finDe(cita) - minutos(cita.hora_inicio)} min</span><span className="mt-1 flex items-center gap-1.5 text-[13px]"><IconoEstado estado={estadoDe(cita)} />{nombreEstado(estadoDe(cita))}</span></span>
        <ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} className="flex-none" />
      </button>
    </li>
  ) }));
  if (!pasado && quien !== "x") {
    let libreDesde = Math.max(APERTURA, ahora === null ? 0 : Math.ceil(ahora / 30) * 30);
    const hueco = (hasta: number) => {
      const desde = libreDesde;
      if (hasta - desde >= 60) filas.push({ orden: desde - .1, nodo: <li key={`h${desde}`} className="py-1.5 pl-20"><button type="button" onClick={() => onNueva({ hora: aHora(desde), empleado: quien || undefined })} className="flex min-h-12 w-full items-center gap-2.5 rounded-[10px] border border-dashed border-borde-campo px-3.5 text-left text-sm"><Plus aria-hidden="true" size={16} className="flex-none" /><span>{nombre ? `${nombre} tiene libre` : "Libre"} de {rango(desde, hasta)}</span></button></li> });
    };
    for (const cita of lista) { hueco(minutos(cita.hora_inicio)); libreDesde = Math.max(libreDesde, finDe(cita)); }
    hueco(CIERRE);
  }
  if (ahora !== null) filas.push({ orden: ahora, nodo: <li key="ahora" aria-label={`Ahora, ${formatTime(aHora(ahora))}`} className="flex items-center gap-2.5 py-2"><Reloj minuto={ahora} /><div className="flex-1"><Ola alto={14} /></div></li> });

  const filtro = (id: string, texto: string, una?: React.ReactNode) => <button key={id} type="button" aria-pressed={quien === id} onClick={() => setQuien(id)} className="elegible flex min-h-11 flex-none items-center gap-2 px-3.5 aria-pressed:border-tinta aria-pressed:bg-tinta">{una}{texto}</button>;
  return <>
    <div role="group" aria-label="Ver citas de" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      {filtro("", "Todas")}
      {personas.map((p) => filtro(p.id, p.nombre, <Una color={colorFor(p.id)} ancho={16} />))}
      {sinAsignar && filtro("x", "Sin asignar", <Una color={colorFor(null)} ancho={16} />)}
    </div>
    <ul className="m-0 list-none p-0">{filas.sort((a, b) => a.orden - b.orden).map((f) => f.nodo)}</ul>
  </>;
}
