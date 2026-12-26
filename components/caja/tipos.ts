export interface Persona { nombre: string; apellido: string | null; telefono?: string | null }
interface CitaCaja {
  fecha: string; hora_inicio: string; nombre_invitado: string | null; telefono_invitado: string | null;
  clientes: Persona | null; servicios: { nombre: string } | null; empleados: Persona | null;
  cita_detalles: { id_servicio: string; subtotal: number; servicios: { nombre: string } | null }[] | null;
}
export interface PorCobrar extends CitaCaja { id: string; id_cliente: string | null; id_empleado: string | null; total: number; estado: string }
export interface Movimiento {
  id: string; tipo: "ingreso" | "egreso"; concepto: string; monto: number; metodo_pago: string; created_at: string; referencia: string | null; observaciones: string | null;
  pago: { id: string; id_cita: string | null; subtotal: number; descuento: number; total: number; adicionales: { concepto: string; monto: number }[]; cita: CitaCaja | null } | null;
}
export interface Promo { id: string; nombre: string; descuento: number; fecha_inicio: string | null; fecha_fin: string | null }
export interface Cierre {
  id: string; fecha: string; total_ingresos: number; total_egresos: number; balance: number; efectivo_esperado: number; efectivo_contado: number | null; diferencia: number | null;
  totales_metodo: Record<string, { ingresos: number; egresos: number }> | null; observaciones: string | null; cerrado_por_email: string | null; cerrado_por_nombre: string | null; created_at: string;
}
export interface CajaDia { movimientos: Movimiento[]; citas: PorCobrar[]; promociones: Promo[]; cierres: Cierre[]; cierresDisponibles: boolean; hoy: string }

export const METODOS = [["efectivo", "Efectivo"], ["yape", "Yape"], ["plin", "Plin"], ["tarjeta", "Tarjeta"], ["transferencia", "Transferencia"]] as const;
export const nombreMetodo = (m: string) => METODOS.find(([id]) => id === m)?.[1] || m;
export const urlDia = (fecha: string) => `/api/caja?desde=${fecha}&hasta=${fecha}&sinAnterior=1`;

/** Totales del día; son los mismos que calcula el servidor al cerrar. */
export function totalesDe(movimientos: Movimiento[]) {
  const suma = (tipo: string, metodo?: string) => movimientos.filter((m) => m.tipo === tipo && (!metodo || m.metodo_pago === metodo)).reduce((t, m) => t + Number(m.monto), 0);
  const entro = suma("ingreso"), salio = suma("egreso");
  return { entro, salio, efectivoEntro: suma("ingreso", "efectivo"), efectivoSalio: suma("egreso", "efectivo") };
}

/** Lee un monto escrito con punto o coma; NaN si no es válido. */
export const aMonto = (texto: string) => (/^\d{1,8}([.,]\d{1,2})?$/.test(texto.trim()) ? Number(texto.trim().replace(",", ".")) : NaN);
export const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Vista previa del cobro. Los descuentos se aplican al precio de la cita, no a los adicionales; el monto final lo fija cobrar_cita. */
export function calcularCobro({ precio, adicionales, promo, descuento, tipo }: { precio: number; adicionales: number[]; promo: number; descuento: number; tipo: "monto_fijo" | "porcentaje" }) {
  const rebajaPromo = redondear(precio * promo / 100); // redondea igual que cobrar_cita, paso a paso
  const rebaja = redondear(rebajaPromo + (tipo === "porcentaje" ? precio * descuento / 100 : descuento));
  return { rebaja, total: redondear(precio + adicionales.reduce((a, b) => a + b, 0) - rebaja), excede: rebaja > precio };
}
