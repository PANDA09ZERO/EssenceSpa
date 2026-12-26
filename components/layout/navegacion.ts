import { CalendarDays, ChartColumn, Contact, List, Sun, Tag, Users, Wallet, type LucideIcon } from "lucide-react";

export interface Seccion { href: string; icono: LucideIcon; nombre: string; roles: string[]; especialista?: string }

// Lo que ve cada rol en el menú. El permiso real lo comprueba cada ruta de /api.
export const SECCIONES: Seccion[] = [
  { href: "/dashboard", icono: Sun, nombre: "Hoy", especialista: "Mi día", roles: ["admin", "recepcionista", "manicurista"] },
  { href: "/dashboard/citas", icono: CalendarDays, nombre: "Agenda", especialista: "Mi semana", roles: ["admin", "recepcionista", "manicurista"] },
  { href: "/dashboard/clientes", icono: Users, nombre: "Clientes", roles: ["admin", "recepcionista"] },
  { href: "/dashboard/caja", icono: Wallet, nombre: "Caja", roles: ["admin", "recepcionista"] },
  { href: "/dashboard/servicios", icono: List, nombre: "Servicios", roles: ["admin", "recepcionista", "manicurista"] },
  { href: "/dashboard/promociones", icono: Tag, nombre: "Promociones", roles: ["admin"] },
  { href: "/dashboard/empleados", icono: Contact, nombre: "Equipo", roles: ["admin"] },
  { href: "/dashboard/reportes", icono: ChartColumn, nombre: "Reportes", roles: ["admin", "recepcionista"] },
];

export const seccionesDe = (rol: string) => SECCIONES.filter((s) => s.roles.includes(rol));
export const nombreSeccion = (seccion: Seccion, rol: string) => (rol === "manicurista" && seccion.especialista) || seccion.nombre;
export const enSeccion = (ruta: string, href: string) => ruta === href || (href !== "/dashboard" && ruta.startsWith(`${href}/`));
