"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Aviso, Campo, Cargando, Encabezado, Mensaje, NoCargo } from "@/components/ui/piezas";
import { addDaysKey, formatDayLabel, formatMonth, isValidDateKey } from "@/lib/lima-time";
import { useAhora } from "@/lib/usar-datos";
import { activa, plural } from "./cita-utils";
import MonthGrid from "./MonthGrid";
import ListaCitas, { type Periodo } from "./ListaCitas";
import { useAgenda } from "./usar-agenda";
import WorkerDayGrid from "./WorkerDayGrid";

/** Agenda de recepción y administración: por día, por mes o en lista con todas las fechas. */
export default function Agenda() {
  const { hoy, minuto } = useAhora(() => agenda.recargar());
  const [fecha, setFecha] = useState(hoy);
  const [vista, setVista] = useState<"dia" | "mes" | "lista">("dia");
  const [periodo, setPeriodo] = useState<Periodo>("proximas");
  const mes = fecha.slice(0, 7);
  const finMes = addDaysKey(`${addDaysKey(`${mes}-28`, 4).slice(0, 7)}-01`, -1);
  const agenda = useAgenda(vista === "lista" ? { proximas: `desde=${hoy}`, anteriores: `hasta=${addDaysKey(hoy, -1)}`, todas: "" }[periodo] : vista === "dia" ? `desde=${fecha}&hasta=${fecha}` : `desde=${mes}-01&hasta=${finMes}`, true);
  const vigentes = agenda.citas.filter(activa).length;
  const { opciones, abrir } = agenda;

  // Enlaces desde la ficha: /dashboard/citas?cliente=… abre una cita nueva para esa persona.
  useEffect(() => {
    const url = new URLSearchParams(window.location.search);
    const dia = url.get("fecha");
    if (isValidDateKey(dia)) setFecha(dia);
  }, []);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("cliente");
    if (!id || !opciones) return;
    window.history.replaceState(null, "", window.location.pathname);
    abrir({ nueva: { cliente: opciones.clientes.find((c) => c.id === id) } });
  }, [opciones, abrir]);

  const mover = (paso: number) => setFecha(vista === "dia" ? addDaysKey(fecha, paso) : addDaysKey(paso > 0 ? finMes : `${mes}-01`, paso));
  const nueva = () => abrir({ nueva: { fecha: fecha < hoy ? hoy : fecha } });

  return <>
    <Encabezado titulo="Agenda" sub={vista === "lista" ? "Todas las fechas" : `${vista === "dia" ? formatDayLabel(fecha) : formatMonth(fecha)}${agenda.cargando || agenda.error ? "" : `, ${vigentes ? plural(vigentes, "cita", "citas") : "sin citas"}`}`}>
      <button type="button" className="btn btn-pri" disabled={!opciones} onClick={nueva}><Plus size={18} strokeWidth={1.6} />Nueva cita</button>
    </Encabezado>
    <div className="flex flex-wrap items-center justify-between gap-3">
      {vista !== "lista" && <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-icono border border-borde-boton bg-hoja" aria-label={vista === "dia" ? "Día anterior" : "Mes anterior"} onClick={() => mover(-1)}><ChevronLeft size={20} strokeWidth={1.6} /></button>
        <button type="button" className="btn-icono border border-borde-boton bg-hoja" aria-label={vista === "dia" ? "Día siguiente" : "Mes siguiente"} onClick={() => mover(1)}><ChevronRight size={20} strokeWidth={1.6} /></button>
        <button type="button" className="btn btn-sec" onClick={() => setFecha(hoy)}>Hoy</button>
        <Campo etiqueta="Ir a una fecha" oculta><input type="date" className="!min-h-11 !w-[158px]" value={fecha} onChange={(e) => { if (isValidDateKey(e.target.value)) setFecha(e.target.value); }} /></Campo>
      </div>}
      <div role="group" aria-label="Vista" className="ml-auto inline-flex gap-1 rounded-xl bg-gris p-1">
        {(["dia", "mes", "lista"] as const).map((v) => <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)} className="min-h-11 rounded-lg px-4 text-[15px] font-medium aria-pressed:bg-hoja aria-pressed:font-semibold">{{ dia: "Día", mes: "Mes", lista: "Lista" }[v]}</button>)}
      </div>
    </div>
    {agenda.errorOpciones && !opciones && <Aviso tipo="mal" titulo="No se pudo cargar la lista de clientes y servicios">Vuelve a intentar en un momento para agendar.</Aviso>}
    {vista === "lista" ? <ListaCitas agenda={agenda} periodo={periodo} onPeriodo={setPeriodo} />
      : agenda.cargando ? <Cargando /> : agenda.error ? <NoCargo titulo="No se pudo cargar la agenda" onRetry={agenda.recargar}>{agenda.error}</NoCargo>
      : vista === "mes" ? <MonthGrid mes={mes} hoy={hoy} citas={agenda.citas} colorFor={agenda.colorFor} onDia={(dia) => { setFecha(dia); setVista("dia"); }} />
      : <>
        {vigentes === 0 && <div className="tarjeta"><Mensaje titulo="No hay citas este día" accion={fecha >= hoy && <button type="button" className="btn btn-sec" disabled={!opciones} onClick={nueva}>Agendar una cita</button>}>{fecha >= hoy ? "Está libre desde temprano." : "Revisa otra fecha con las flechas."}</Mensaje></div>}
        {(vigentes > 0 || agenda.citas.length > 0) && <WorkerDayGrid citas={agenda.citas} opciones={opciones} colorFor={agenda.colorFor} ahora={fecha === hoy ? minuto : null} pasado={fecha < hoy} onSelect={(c) => abrir({ cita: c.id })} onNueva={(inicial) => abrir({ nueva: { fecha, ...inicial } })} />}
      </>}
    {agenda.panel}
  </>;
}
