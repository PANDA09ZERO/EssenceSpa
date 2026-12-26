import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** S/ 1,234.50 */
export function soles(monto: number | string | null | undefined): string {
  return `S/\u00a0${(Number(monto) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** 14:30 → 2:30 p. m. (sin saltos de línea entre la hora y el sufijo). */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  const h = parseInt(hours, 10);
  return `${h % 12 || 12}:${minutes} ${h >= 12 ? "p" : "a"}.\u00a0m.`.replace(" ", "\u00a0");
}

/** Hora de Lima de un registro guardado en UTC. */
export function horaDe(fecha: string): string {
  return formatTime(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit" }).format(new Date(fecha)));
}

// Los servicios se registran en MAYÚSCULAS; para mostrarlos se pasan a oración
// ("MANICURA EN GEL" → "Manicura en gel"). Respeta nombres ya escritos con minúsculas.
export function formatServiceName(name: string | null | undefined): string {
  const trimmed = (name || "").trim();
  if (trimmed !== trimmed.toLocaleUpperCase("es") || !/[A-ZÁÉÍÓÚÑ]/.test(trimmed)) return trimmed;
  return trimmed.charAt(0) + trimmed.slice(1).toLocaleLowerCase("es");
}

/** Busca sin distinguir mayúsculas ni tildes. */
export const normalizar = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Enlace de WhatsApp para un celular peruano; null si el número no sirve. */
export function whatsapp(telefono: string | null | undefined): string | null {
  const digits = (telefono || "").replace(/\D/g, "").replace(/^51(?=9\d{8}$)/, "");
  return /^9\d{8}$/.test(digits) ? `https://wa.me/51${digits}` : null;
}
