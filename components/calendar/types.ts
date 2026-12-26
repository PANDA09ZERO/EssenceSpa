// Tipos compartidos del módulo de citas / calendario.
export interface Pago { total: number; metodo_pago: string; created_at: string; estado: string }
export interface Appointment {
  id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string | null;
  estado: string;
  notas: string | null;
  id_cliente: string | null;
  id_empleado: string | null;
  id_servicio: string | null;
  nombre_invitado: string | null;
  clientes: { nombre: string; apellido: string | null; telefono?: string | null } | null;
  servicios: { nombre: string; duracion?: number } | null;
  empleados: { nombre: string; apellido: string | null } | null;
  cita_detalles: { id_servicio: string; subtotal?: number; servicios: { nombre: string; duracion?: number } | null }[] | null;
  /** Solo los reciben administración y recepción. */
  total?: number;
  telefono_invitado?: string | null;
  pagos?: Pago | Pago[] | null;
}
export interface Cliente { id: string; nombre: string; apellido?: string | null; telefono?: string | null; email?: string | null }
export interface Opciones {
  clientes: Cliente[];
  servicios: { id: string; nombre: string; precio: number; duracion: number | null }[];
  empleados: { id: string; nombre: string; apellido: string | null; /** null: ya no está en el equipo, pero conserva sus citas. */ rol: string | null; created_at: string }[];
}
