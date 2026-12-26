import type { SupabaseClient } from "@supabase/supabase-js";

const BASE = "id, id_cliente, id_empleado, id_servicio, fecha, hora_inicio, hora_fin, estado, notas, nombre_invitado, servicios(nombre, duracion), empleados(nombre, apellido)";

/** Quien atiende no recibe teléfonos ni montos: solo lo que necesita para su día. */
export function citasSelect(rol: string): string {
  return rol === "admin" || rol === "recepcionista"
    ? `${BASE}, total, telefono_invitado, clientes(nombre, apellido, telefono), cita_detalles(id_servicio, subtotal, servicios(nombre, duracion)), pagos(total, metodo_pago, created_at, estado)`
    : `${BASE}, clientes(nombre, apellido), cita_detalles(id_servicio, servicios(nombre, duracion))`;
}

export const CITA_PAGADA = "Esta cita ya está cobrada. Por eso no se puede cambiar ni eliminar.";

export async function citaPagada(supabase: SupabaseClient, id: string): Promise<{ pagada: boolean; error?: string }> {
  const { data, error } = await supabase.from("pagos").select("id").eq("id_cita", id).eq("estado", "pagado").limit(1);
  return { pagada: Boolean(data?.length), error: error?.message };
}

/** Cambios que puede hacer quien atiende: empezar su atención, y nada más. */
export function puedeCambiarEstado(body: Record<string, unknown>, estadoActual: string): boolean {
  return Object.keys(body).length === 1
    && body.estado === "en_progreso"
    && (estadoActual === "pendiente" || estadoActual === "confirmada");
}
