import { Una } from "@/components/ui/piezas";
import { addDaysKey, formatDayLabel } from "@/lib/lima-time";
import { cn } from "@/lib/utils";
import { activa, plural } from "./cita-utils";
import type { Appointment } from "./types";
import type { WorkerColorFn } from "./worker-colors";

export default function MonthGrid({ mes, hoy, citas, colorFor, onDia }: { mes: string; hoy: string; citas: Appointment[]; colorFor: WorkerColorFn; onDia: (fecha: string) => void }) {
  const primero = new Date(`${mes}-01T12:00:00Z`);
  const antes = (primero.getUTCDay() + 6) % 7;
  const dias = new Date(Date.UTC(primero.getUTCFullYear(), primero.getUTCMonth() + 1, 0)).getUTCDate();
  return <>
    <div className="tarjeta overflow-hidden">
      <div aria-hidden="true" className="grid grid-cols-7 border-b border-borde">{["lun", "mar", "mié", "jue", "vie", "sáb", "dom"].map((d) => <span key={d} className="chico py-2.5 text-center font-medium">{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-px bg-borde">
        {Array.from({ length: Math.ceil((antes + dias) / 7) * 7 }, (_, i) => {
          if (i < antes || i >= antes + dias) return <span key={i} className="min-h-14 bg-[#EFEEE6] md:min-h-[104px]" />;
          const fecha = addDaysKey(`${mes}-01`, i - antes);
          const propias = citas.filter((c) => c.fecha === fecha && activa(c));
          return (
            <button key={i} type="button" onClick={() => onDia(fecha)} aria-label={`${formatDayLabel(fecha)}, ${propias.length ? plural(propias.length, "cita", "citas") : "sin citas"}`} className="flex min-h-14 flex-col items-center gap-0.5 bg-hoja px-0.5 py-1.5 -outline-offset-2 transition-colors duration-150 hover:bg-papel md:min-h-[104px] md:items-start md:gap-2.5 md:p-2.5">
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg text-[15px] font-medium tabular-nums", fecha === hoy && "bg-luz font-semibold")}>{i - antes + 1}</span>
              {propias.length > 0 && <span className="text-xs tabular-nums text-tinta-suave md:text-sm">{propias.length}<span className="max-md:hidden">{propias.length === 1 ? " cita" : " citas"}</span></span>}
              <span className="mt-auto hidden flex-wrap gap-1 md:flex">{[...new Set(propias.map((c) => c.id_empleado))].slice(0, 6).map((id) => <Una key={id || "x"} color={colorFor(id)} ancho={14} />)}</span>
            </button>
          );
        })}
      </div>
    </div>
    <p className="texto">Toca un día para ver sus citas y las horas libres.</p>
  </>;
}
