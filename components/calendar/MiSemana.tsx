"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Cargando, Encabezado, IconoEstado, NoCargo, nombreEstado } from "@/components/ui/piezas";
import { addDaysKey, formatDayLabel } from "@/lib/lima-time";
import { useAhora } from "@/lib/usar-datos";
import { formatTime } from "@/lib/utils";
import { activa, clienteDe, porHora, serviciosDe } from "./cita-utils";
import { useAgenda } from "./usar-agenda";

const lunesDe = (fecha: string) => addDaysKey(fecha, -((new Date(`${fecha}T12:00:00Z`).getUTCDay() + 6) % 7));

export default function MiSemana() {
  const { hoy } = useAhora(() => agenda.recargar());
  const [lunes, setLunes] = useState(() => lunesDe(hoy));
  const agenda = useAgenda(`desde=${lunes}&hasta=${addDaysKey(lunes, 6)}`, false);
  const dias = Array.from({ length: 7 }, (_, i) => addDaysKey(lunes, i));
  return <>
    <Encabezado titulo="Mi semana" sub={`Del ${formatDayLabel(lunes).toLowerCase()} al ${formatDayLabel(dias[6]).toLowerCase()}`}>
      <button type="button" className="btn-icono border border-borde-boton bg-hoja" aria-label="Semana anterior" onClick={() => setLunes(addDaysKey(lunes, -7))}><ChevronLeft size={20} strokeWidth={1.6} /></button>
      <button type="button" className="btn-icono border border-borde-boton bg-hoja" aria-label="Semana siguiente" onClick={() => setLunes(addDaysKey(lunes, 7))}><ChevronRight size={20} strokeWidth={1.6} /></button>
      {lunes !== lunesDe(hoy) && <button type="button" className="btn btn-sec" onClick={() => setLunes(lunesDe(hoy))}>Esta semana</button>}
    </Encabezado>
    {agenda.cargando ? <Cargando /> : agenda.error ? <NoCargo titulo="No se pudieron cargar tus citas" onRetry={agenda.recargar}>{agenda.error}</NoCargo> : (
      <div className="grid gap-7 md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] md:gap-6">
        {dias.map((dia) => {
          const citas = agenda.citas.filter((c) => c.fecha === dia && activa(c)).sort(porHora);
          return <section key={dia}>
            <h2 className="border-b border-borde pb-2.5 font-texto text-[17px] font-semibold">{dia === hoy ? <span className="rounded-lg bg-luz px-2 py-1">Hoy, {formatDayLabel(dia).split(" de ")[0].toLowerCase()}</span> : formatDayLabel(dia).split(" de ")[0]}</h2>
            {citas.length ? citas.map((c) => <button key={c.id} type="button" onClick={() => agenda.abrir({ cita: c.id })} className="tarjeta mt-2.5 block w-full !rounded-xl p-3.5 text-left transition-colors duration-150 hover:bg-oliva-suave"><span className="block text-sm tabular-nums">{formatTime(c.hora_inicio)}</span><span className="mt-0.5 block font-semibold [overflow-wrap:anywhere]">{clienteDe(c)}</span><span className="block text-sm">{serviciosDe(c)}</span><span className="chico mt-1 flex items-center gap-1.5"><IconoEstado estado={c.estado} />{nombreEstado(c.estado)}</span></button>) : <p className="texto pt-3.5">Sin citas</p>}
          </section>;
        })}
      </div>
    )}
    {agenda.panel}
  </>;
}
