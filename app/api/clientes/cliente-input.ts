import { optionalText, requiredText } from "@/lib/api-input";
import { isValidDateKey } from "@/lib/lima-time";

/** Campos editables de un cliente (evita asignación masiva). */
export function clienteFromBody(body: Record<string, unknown>) {
  const nombre = requiredText(body.nombre, 120);
  if (!nombre) return { error: "El nombre es obligatorio" };
  const email = optionalText(body.email, 160)?.toLowerCase() || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "El correo no es válido" };
  const fecha_nacimiento = optionalText(body.fecha_nacimiento, 10);
  if (fecha_nacimiento && !isValidDateKey(fecha_nacimiento)) return { error: "La fecha de cumpleaños no es válida" };
  return { value: { nombre, apellido: requiredText(body.apellido, 120), email, telefono: optionalText(body.telefono, 40), fecha_nacimiento } };
}
