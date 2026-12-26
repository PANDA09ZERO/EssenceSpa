"use client";

import { useState } from "react";
import { Campo, Cargando, Mensaje, NoCargo, nombreEstado } from "@/components/ui/piezas";
import { formatDayLabel } from "@/lib/lima-time";
import { estadoDe, plural, porHora } from "./cita-utils";
import FilaCita from "./FilaCita";
import type { useAgenda } from "./usar-agenda";

export type Periodo = "proximas" | "anteriores" | "todas";
const ESTADOS = ["pendiente", "confirmada", "en_progreso", "completada", "cobrada", "cancelada"];
const PAGINA = 50;

/** Citas de todas las fechas, con filtro por estado. */
export default function ListaCitas({ agenda, periodo, onPeriodo }: { agenda: ReturnType<typeof useAgenda>; periodo: Periodo; onPeriodo: (p: Periodo) => void }) {
  const [estado, setEstado] = useState("");
  const [cuantas, setCuantas] = useState(PAGINA);
  // Las próximas empiezan por la más cercana; el resto, por la más reciente.
  const citas = agenda.citas.filter((c) => !estado || estadoDe(c) === estado).sort((a, b) => (periodo === "proximas" ? porHora(a, b) : b.fecha.localeCompare(a.fecha) || porHora(a, b)));
  const visibles = citas.slice(0, cuantas);
  const dias = [...new Set(visibles.map((c) => c.fecha))];
  return <>
    <div className="flex flex-wrap items-end gap-3">
      <Campo etiqueta="Fechas" className="flex-[1_1_150px] md:max-w-[220px]"><select value={periodo} onChange={(e) => { onPeriodo(e.target.value as Periodo); setCuantas(PAGINA); }}><option value="proximas">Desde hoy</option><option value="anteriores">Anteriores</option><option value="todas">Todas las fechas</option></select></Campo>
      <Campo etiqueta="Estado" className="flex-[1_1_150px] md:max-w-[220px]"><select value={estado} onChange={(e) => { setEstado(e.target.value); setCuantas(PAGINA); }}><option value="">Todos</option>{ESTADOS.map((e) => <option key={e} value={e}>{e === "completada" ? "Atendida sin cobrar" : nombreEstado(e)}</option>)}</select></Campo>
      {!agenda.cargando && !agenda.error && <p aria-live="polite" className="texto w-full md:w-auto md:pb-3">{plural(citas.length, "cita", "citas")}</p>}
    </div>
    {agenda.cargando ? <Cargando /> : agenda.error ? <NoCargo titulo="No se pudieron cargar las citas" onRetry={agenda.recargar}>{agenda.error}</NoCargo>
      : citas.length === 0 ? <div className="tarjeta"><Mensaje titulo="No hay citas con ese filtro">Prueba con otro estado u otras fechas.</Mensaje></div>
      : dias.map((dia) => <section key={dia}><h2 className="mb-1 font-texto text-base font-semibold">{formatDayLabel(dia)} de {dia.slice(0, 4)}</h2><ul className="lista">{visibles.filter((c) => c.fecha === dia).map((c) => <FilaCita key={c.id} cita={c} colorFor={agenda.colorFor} onSelect={() => agenda.abrir({ cita: c.id })} />)}</ul></section>)}
    {!agenda.cargando && citas.length > cuantas && <button type="button" className="btn btn-sec self-center" onClick={() => setCuantas(cuantas + PAGINA)}>Ver {Math.min(PAGINA, citas.length - cuantas)} más</button>}
  </>;
}
