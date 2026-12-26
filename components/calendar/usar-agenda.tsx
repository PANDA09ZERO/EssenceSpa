"use client";

import { useMemo, useState } from "react";
import { useDatos } from "@/lib/usar-datos";
import AppointmentDetail from "./AppointmentDetail";
import AppointmentForm, { type CitaInicial } from "./AppointmentForm";
import type { Appointment, Opciones } from "./types";
import { buildWorkerColors } from "./worker-colors";

type Abierto = { cita: string; vista?: "asignar" | "comprobante" } | { nueva: CitaInicial } | null;

/** Citas de un rango, opciones para agendar y el panel que esté abierto. Lo comparten Hoy, Agenda y la ficha. */
export function useAgenda(consulta: string, equipo: boolean) {
  const citas = useDatos<{ data: Appointment[] }>(`/api/citas?${consulta}`);
  const opciones = useDatos<Opciones>(equipo ? "/api/citas/opciones" : null);
  const [abierto, abrir] = useState<Abierto>(null);
  const lista = useMemo(() => citas.datos?.data || [], [citas.datos]);
  const colorFor = useMemo(() => buildWorkerColors(lista, opciones.datos?.empleados), [lista, opciones.datos]);
  const recargar = () => { void citas.recargar(); void opciones.recargar(); };

  const elegida = abierto && "cita" in abierto ? lista.find((c) => c.id === abierto.cita) : undefined;
  const cerrar = () => abrir(null);
  const panel = abierto && "nueva" in abierto
    ? opciones.datos && <AppointmentForm inicial={abierto.nueva} opciones={opciones.datos} colorFor={colorFor} onClose={cerrar} onSaved={() => { cerrar(); recargar(); }} />
    : elegida && abierto && "cita" in abierto && <AppointmentDetail key={`${elegida.id}${abierto.vista || ""}`} cita={elegida} vistaInicial={abierto.vista} opciones={opciones.datos} colorFor={colorFor} onClose={cerrar} onCambio={recargar} onNueva={(nueva) => abrir({ nueva })} />;

  return { citas: lista, cargando: citas.cargando, error: citas.error, errorOpciones: opciones.error, recargar, opciones: opciones.datos, colorFor, abrir, panel };
}
