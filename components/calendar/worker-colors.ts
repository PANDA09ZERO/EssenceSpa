import type { Appointment } from "./types";

export interface WorkerColor {
  /** Tono de la uña y del borde de sus citas. */
  solid: string;
  /** Letra legible sobre la uña. */
  ink: string;
  /** Fondo suave de sus citas; el texto encima siempre es tinta. */
  soft: string;
}

// Esmaltes del local. Los primeros son los más distintos entre sí; las letras cumplen contraste AA.
export const WORKER_PALETTE: WorkerColor[] = [
  { solid: "#7A2B3D", ink: "#FFFFFF", soft: "#F4E7E9" },
  { solid: "#E3B341", ink: "#32301A", soft: "#FBF3DD" },
  { solid: "#E2A9B2", ink: "#32301A", soft: "#FBF0F1" },
  { solid: "#567263", ink: "#FFFFFF", soft: "#E9EFEB" },
  { solid: "#32301A", ink: "#FFFFFF", soft: "#EDECE4" },
  { solid: "#3E6C8F", ink: "#FFFFFF", soft: "#E6EEF4" },
  { solid: "#A9552A", ink: "#FFFFFF", soft: "#F7EAE2" },
  { solid: "#6F5490", ink: "#FFFFFF", soft: "#EEEAF4" },
];

export const UNASSIGNED_COLOR: WorkerColor = { solid: "#D3D1C2", ink: "#32301A", soft: "#EFEEE6" };

export interface WorkerRef { id: string; created_at?: string | null }

/**
 * Asigna a cada trabajador un color según el orden en que se creó en el sistema:
 * el primero recibe el primer tono, el segundo el siguiente, etc. Así:
 * - cada trabajador conserva su color en todas las fechas y pantallas;
 * - al crear un trabajador nuevo recibe el siguiente tono sin cambiar el de los demás;
 * - los tonos no se repiten mientras haya hasta 8 trabajadores.
 * Si aún no se cargó la lista del equipo, se usa como respaldo el orden de los ids
 * que aparecen en las citas.
 */
export function buildWorkerColors(appointments: Pick<Appointment, "id_empleado">[], employees: WorkerRef[] = []) {
  const ordered = [...employees]
    // Sin fecha de creación van al final; el id desempata para que el orden sea estable.
    .sort((a, b) => (a.created_at ? 0 : 1) - (b.created_at ? 0 : 1) || (a.created_at || "").localeCompare(b.created_at || "") || a.id.localeCompare(b.id))
    .map((employee) => employee.id);
  const known = new Set(ordered);
  const extra = [...new Set(appointments.map((cita) => cita.id_empleado).filter((id): id is string => Boolean(id) && !known.has(id!)))].sort();
  const assigned = new Map([...ordered, ...extra].map((id, index) => [id, WORKER_PALETTE[index % WORKER_PALETTE.length]] as const));
  return (id: string | null | undefined): WorkerColor => (id && assigned.get(id)) || UNASSIGNED_COLOR;
}

export type WorkerColorFn = ReturnType<typeof buildWorkerColors>;
