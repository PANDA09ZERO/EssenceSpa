import type { Appointment, Opciones } from "./types";
import { formatServiceName, formatTime } from "@/lib/utils";

const SIN_DURACION = 60; // igual que el control de cruces del servidor

export function nombreCompleto(persona: { nombre?: string | null; apellido?: string | null } | null | undefined): string {
  return persona ? `${persona.nombre || ""} ${persona.apellido || ""}`.trim() : "";
}
export const primerNombre = (nombre: string) => nombre.split(" ")[0];

/** Nombre visible de una cita: cliente registrado, persona sin registro o un texto neutro. */
export const clienteDe = (cita: Pick<Appointment, "clientes" | "nombre_invitado">) => nombreCompleto(cita.clientes) || cita.nombre_invitado?.trim() || "Sin nombre";
export const telefonoDe = (cita: Appointment) => cita.clientes?.telefono || cita.telefono_invitado || null;
export const atiende = (cita: Appointment) => nombreCompleto(cita.empleados);

export function serviciosDe(cita: Appointment): string {
  const nombres = (cita.cita_detalles || []).map((detalle) => detalle.servicios?.nombre).filter(Boolean);
  return (nombres.length ? nombres : [cita.servicios?.nombre]).map(formatServiceName).filter(Boolean).join(", ") || "Sin servicio";
}

export function minutos(hora: string | null | undefined): number {
  const [h, m] = (hora || "0:0").split(":").map(Number);
  return h * 60 + (m || 0);
}
export const aHora = (total: number) => `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

/** Minuto en que termina: la hora guardada o, si falta, la duración de sus servicios. */
export function finDe(cita: Appointment): number {
  const inicio = minutos(cita.hora_inicio);
  if (cita.hora_fin && minutos(cita.hora_fin) > inicio) return minutos(cita.hora_fin);
  const suma = (cita.cita_detalles || []).reduce((total, detalle) => total + Number(detalle.servicios?.duracion || 0), 0);
  return inicio + (suma || Number(cita.servicios?.duracion) || SIN_DURACION);
}

/** "9:00 a 10:30 a. m." o "11:30 a. m. a 1:00 p. m." */
export function rango(inicio: number, fin: number): string {
  const a = formatTime(aHora(inicio)), b = formatTime(aHora(Math.min(fin, 1439)));
  return `${inicio < 720 === fin < 720 ? a.replace(/\u00a0.*/, "") : a} a ${b}`;
}
export const horarioDe = (cita: Appointment) => rango(minutos(cita.hora_inicio), finDe(cita));

export function pagoDe(cita: Appointment) {
  return [cita.pagos || []].flat().find((pago) => pago.estado === "pagado") || null;
}
/** Estado que se muestra: una cita atendida y pagada se distingue de una sin cobrar. */
export const estadoDe = (cita: Appointment) => (pagoDe(cita) ? "cobrada" : cita.estado);
export const activa = (cita: Appointment) => cita.estado !== "cancelada";
export const porHora = (a: Appointment, b: Appointment) => a.fecha.localeCompare(b.fecha) || minutos(a.hora_inicio) - minutos(b.hora_inicio);

/** Primera cita activa de esa persona que se cruza con el rango. */
export function cruce(citas: Appointment[], idEmpleado: string, inicio: number, fin: number, excepto?: string) {
  return citas.find((cita) => cita.id !== excepto && cita.id_empleado === idEmpleado && activa(cita) && inicio < finDe(cita) && minutos(cita.hora_inicio) < fin);
}

/** Especialistas primero; luego quien también tenga citas asignadas. */
export function quienesAtienden(opciones: Opciones | null, citas: Appointment[]) {
  const conCitas = new Set(citas.map((cita) => cita.id_empleado));
  return (opciones?.empleados || []).filter((empleado) => empleado.rol === "manicurista" || conCitas.has(empleado.id));
}

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
