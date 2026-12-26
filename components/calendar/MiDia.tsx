"use client";

import { Aviso, Cargando, Encabezado, Estado, NoCargo, Ola } from "@/components/ui/piezas";
import { addDaysKey, formatDayLabel } from "@/lib/lima-time";
import { useAhora } from "@/lib/usar-datos";
import { formatTime } from "@/lib/utils";
import { activa, aHora, clienteDe, finDe, minutos, plural, porHora, primerNombre, serviciosDe } from "./cita-utils";
import FilaCita from "./FilaCita";
import { useAgenda } from "./usar-agenda";

/** Inicio de quien atiende: su cita actual en grande y el resto de su día. */
export default function MiDia({ nombre }: { nombre: string }) {
  const { hoy, minuto } = useAhora(() => agenda.recargar());
  const manana = addDaysKey(hoy, 1);
  const agenda = useAgenda(`desde=${hoy}&hasta=${manana}`, false);
  const citas = agenda.citas.filter(activa).sort(porHora);
  const mias = citas.filter((c) => c.fecha === hoy), otro = citas.filter((c) => c.fecha === manana);
  const abiertas = mias.filter((c) => c.estado !== "completada");
  const actual = abiertas.find((c) => c.estado === "en_progreso") || abiertas.find((c) => minutos(c.hora_inicio) <= minuto && finDe(c) > minuto) || abiertas.find((c) => minutos(c.hora_inicio) > minuto);
  const resto = mias.filter((c) => c !== actual);
  const ultima = mias.at(-1);

  if (agenda.error && !agenda.citas.length) return <NoCargo titulo="No se pudieron cargar tus citas" onRetry={agenda.recargar}>{agenda.error}</NoCargo>;
  return <>
    <Encabezado titulo={`Tu día, ${primerNombre(nombre)}`} sub={`${formatDayLabel(hoy)}${agenda.cargando ? "" : `, ${mias.length ? plural(mias.length, "cita", "citas") : "sin citas"}`}`} />
    {agenda.cargando ? <Cargando filas={3} /> : <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-12">
      <section aria-labelledby="ah" className="tarjeta flex min-w-0 flex-col gap-[18px] overflow-hidden px-4 py-5 md:p-8 lg:flex-[1.3_1_420px]">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="ah" className="titulo-2">{actual && actual.estado !== "en_progreso" && minutos(actual.hora_inicio) > minuto ? `Sigue, a las ${formatTime(actual.hora_inicio)}` : `Ahora, ${formatTime(aHora(minuto))}`}</h2>{actual && <Estado estado={actual.estado} />}</div>
        <Ola alto={18} />
        {actual ? <>
          <div><p className="font-titulo text-[34px] leading-[1.1] md:text-[44px] [overflow-wrap:anywhere]">{clienteDe(actual)}</p><p className="texto mt-1.5 !text-[17px]">{serviciosDe(actual)}, hasta las {formatTime(aHora(finDe(actual)))}</p></div>
          {actual.notas?.trim() && <p className="rounded-xl bg-luz-suave px-4 py-3.5 text-base [overflow-wrap:anywhere]">{actual.notas}</p>}
          {actual.estado === "en_progreso" ? <p className="chico">Al terminar, avisa a recepción para el cobro.</p> : <button type="button" className="btn btn-pri btn-alto" onClick={() => agenda.abrir({ cita: actual.id })}>Ver la cita</button>}
        </> : <p className="texto !text-base">{mias.length ? "Terminaste todas tus citas de hoy." : "Hoy no tienes citas. Si te asignan una, aparecerá aquí."}</p>}
      </section>
      <div className="flex min-w-0 flex-col gap-8 lg:flex-[1_1_360px]">
        <section><h2 className="titulo-2 mb-2">El resto de tu día</h2><ul className="lista">
          {resto.map((c) => <FilaCita key={c.id} cita={c} onSelect={() => agenda.abrir({ cita: c.id })} />)}
          <li className="texto py-4 !text-base">{ultima ? `Desde las ${formatTime(aHora(finDe(ultima)))} no tienes más citas.` : "Sin citas."}</li>
        </ul></section>
        <section><h2 className="titulo-2 mb-2">Mañana, {formatDayLabel(manana).split(" de ")[0].toLowerCase()}</h2><ul className="lista">
          {otro.map((c) => <FilaCita key={c.id} cita={c} onSelect={() => agenda.abrir({ cita: c.id })} />)}
          {!otro.length && <li className="texto py-4 !text-base">Mañana no tienes citas.</li>}
        </ul></section>
      </div>
    </div>}
    {agenda.error && agenda.citas.length > 0 && <Aviso tipo="ojo" titulo="No se pudo actualizar">Ves tus citas como estaban hace un momento.</Aviso>}
    {agenda.panel}
  </>;
}
