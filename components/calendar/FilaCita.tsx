import type { ReactNode } from "react";
import { Estado, Una } from "@/components/ui/piezas";
import { formatTime } from "@/lib/utils";
import { atiende, clienteDe, estadoDe, primerNombre, serviciosDe } from "./cita-utils";
import type { Appointment } from "./types";
import type { WorkerColorFn } from "./worker-colors";

/** Una cita en una lista: hora, uña de quien atiende, cliente y servicio. */
export default function FilaCita({ cita, colorFor, onSelect, children }: { cita: Appointment; colorFor?: WorkerColorFn; onSelect: () => void; children?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3 md:gap-4">
      <span className="w-20 flex-none text-[15px] font-semibold tabular-nums">{formatTime(cita.hora_inicio)}</span>
      {colorFor && <Una nombre={atiende(cita)} color={colorFor(cita.id_empleado)} />}
      <button type="button" onClick={onSelect} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-lg text-left">
        <span className="text-base font-semibold [overflow-wrap:anywhere]">{clienteDe(cita)}</span>
        <span className="chico">{serviciosDe(cita)}{colorFor && (cita.id_empleado ? `, con ${primerNombre(atiende(cita))}` : ", sin asignar")}</span>
      </button>
      {children || <Estado estado={estadoDe(cita)} className="max-sm:hidden" />}
    </li>
  );
}
