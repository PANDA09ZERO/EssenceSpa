"use client";

import { Una } from "@/components/ui/piezas";
import { cruce, horarioDe, nombreCompleto, plural, quienesAtienden } from "./cita-utils";
import type { Appointment, Opciones } from "./types";
import type { WorkerColorFn } from "./worker-colors";

/** Elige quién atiende y muestra si está libre a la hora indicada. */
export default function QuienAtiende({ opciones, citas, inicio, duracion, value, onChange, colorFor, excepto, sinAsignar = true }: {
  opciones: Opciones; citas: Appointment[]; inicio: number | null; duracion: number; value: string; onChange: (id: string) => void; colorFor: WorkerColorFn; excepto?: string; sinAsignar?: boolean;
}) {
  const habituales = quienesAtienden(opciones, citas).map((e) => e.id);
  // Se puede asignar a cualquiera del equipo; primero quienes atienden siempre.
  const personas = opciones.empleados.filter((e) => e.rol || e.id === value).sort((a, b) => Number(habituales.includes(b.id)) - Number(habituales.includes(a.id)) || a.nombre.localeCompare(b.nombre));
  const detalle = (id: string) => {
    if (inicio === null) return plural(citas.filter((c) => c.id_empleado === id && c.estado !== "cancelada" && c.id !== excepto).length, "cita ese día", "citas ese día");
    const otra = cruce(citas, id, inicio, inicio + duracion, excepto);
    return otra ? `Tiene otra cita de ${horarioDe(otra)}` : "Libre a esa hora";
  };
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="etiqueta">Quién atiende</legend>
      {personas.map((persona) => (
        <label key={persona.id} className="opcion">
          <input type="radio" name="quien" checked={value === persona.id} onChange={() => onChange(persona.id)} />
          <Una nombre={persona.nombre} color={colorFor(persona.id)} ancho={24} />
          <span className="min-w-0 flex-1"><span className="block font-semibold">{nombreCompleto(persona)}</span><span className="chico">{detalle(persona.id)}</span></span>
        </label>
      ))}
      {sinAsignar && <label className="opcion"><input type="radio" name="quien" checked={value === ""} onChange={() => onChange("")} /><Una color={colorFor(null)} ancho={24} /><span className="font-semibold">Decidir después</span></label>}
    </fieldset>
  );
}
