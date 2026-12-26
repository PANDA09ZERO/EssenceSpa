import { NextRequest, NextResponse } from "next/server";
import { isValidDateKey } from "@/lib/lima-time";
import { requireEmployeeRequest, STAFF } from "@/lib/employee-api-auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { conflictMessage, findEmpleadoConflict, toHHMM, toMinutes } from "@/lib/cita-conflicts";
import { citaPagada, citasSelect, CITA_PAGADA, puedeCambiarEstado } from "@/lib/citas-access";

const ESTADOS_PERMITIDOS = new Set(["pendiente", "confirmada", "en_progreso", "completada", "cancelada"]);

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireEmployeeRequest(request);
  if ("error" in session) return session.error;
  const supabase = createSupabaseAdminClient();
  const { id } = await params;
  const { rol, id: empleadoId } = session.employee;
  let query = supabase.from("citas").select(citasSelect(rol)).eq("id", id);
  if (!STAFF.roles.includes(rol)) query = query.eq("id_empleado", empleadoId);
  const { data, error } = await query.maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });
  return NextResponse.json({ data });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireEmployeeRequest(request);
  if ("error" in session) return session.error;
  const supabase = createSupabaseAdminClient();
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es válido" }, { status: 400 });
  }

  const { data: existing, error: findError } = await supabase
    .from("citas")
    .select("id, id_cliente, id_empleado, id_servicio, fecha, hora_inicio, hora_fin, estado, notas, total, nombre_invitado, telefono_invitado")
    .eq("id", id)
    .maybeSingle();
  if (findError) return NextResponse.json({ error: findError.message }, { status: 400 });
  if (!existing) return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });

  const { rol, id: empleadoId } = session.employee;
  if (!STAFF.roles.includes(rol)) {
    // Quien atiende solo puede marcar el avance de sus propias citas.
    if (existing.id_empleado !== empleadoId) return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });
    if (!puedeCambiarEstado(body, existing.estado)) return NextResponse.json({ error: STAFF.message }, { status: 403 });
  }
  const pago = await citaPagada(supabase, id);
  if (pago.error) return NextResponse.json({ error: pago.error }, { status: 400 });
  if (pago.pagada) return NextResponse.json({ error: CITA_PAGADA }, { status: 409 });

  // Detalles actuales: se leen primero para resolver los servicios por
  // defecto (una cita puede tener varios servicios en cita_detalles).
  const { data: currentDetails, error: detailsReadError } = await supabase.from("cita_detalles").select("id_servicio, subtotal").eq("id_cita", id);
  if (detailsReadError) return NextResponse.json({ error: detailsReadError.message }, { status: 400 });
  const currentIds = new Set((currentDetails || []).map((detail) => detail.id_servicio));

  // Servicios: se toman los enviados o, si no, los actuales de la cita.
  let serviceIds: string[];
  if (Array.isArray(body.servicios)) {
    serviceIds = [...new Set(body.servicios.filter((serviceId): serviceId is string => typeof serviceId === "string" && serviceId.length > 0))];
  } else if (typeof body.id_servicio === "string" && body.id_servicio) {
    serviceIds = [body.id_servicio];
  } else if (currentIds.size > 0) {
    serviceIds = [...currentIds];
  } else if (existing.id_servicio) {
    serviceIds = [existing.id_servicio];
  } else {
    serviceIds = [];
  }
  if (serviceIds.length === 0) return NextResponse.json({ error: "Debes indicar al menos un servicio" }, { status: 400 });

  const fecha = typeof body.fecha === "string" && body.fecha ? body.fecha : existing.fecha;
  const horaInicio = typeof body.hora_inicio === "string" && body.hora_inicio ? body.hora_inicio : existing.hora_inicio;
  const idCliente = Object.prototype.hasOwnProperty.call(body, "id_cliente")
    ? (typeof body.id_cliente === "string" && body.id_cliente ? body.id_cliente : null)
    : existing.id_cliente;
  const nombreInvitado = body.nombre_invitado === undefined
    ? existing.nombre_invitado
    : (typeof body.nombre_invitado === "string" && body.nombre_invitado.trim() ? body.nombre_invitado.trim().slice(0, 120) : null);
  const telefonoInvitado = body.telefono_invitado === undefined
    ? existing.telefono_invitado
    : (typeof body.telefono_invitado === "string" && body.telefono_invitado.trim() ? body.telefono_invitado.trim().slice(0, 40) : null);
  const finalNombreInvitado = idCliente ? null : nombreInvitado;
  const finalTelefonoInvitado = idCliente ? null : telefonoInvitado;
  const idEmpleado = body.id_empleado === undefined
    ? existing.id_empleado
    : (typeof body.id_empleado === "string" && body.id_empleado ? body.id_empleado : null);
  const estado = typeof body.estado === "string" && ESTADOS_PERMITIDOS.has(body.estado) ? body.estado : existing.estado;
  const notas = body.notas === undefined
    ? existing.notas
    : (typeof body.notas === "string" && body.notas.trim() ? body.notas.trim().slice(0, 1000) : null);

  if (!isValidDateKey(fecha)) return NextResponse.json({ error: "La fecha no es válida" }, { status: 400 });
  if (serviceIds.length > 20) return NextResponse.json({ error: "Demasiados servicios en una cita" }, { status: 400 });
  const startMinutes = toMinutes(horaInicio);
  if (startMinutes === null) return NextResponse.json({ error: "La hora de inicio no es válida" }, { status: 400 });
  if (!idCliente && !finalNombreInvitado) return NextResponse.json({ error: "El cliente o el nombre del invitado es obligatorio" }, { status: 400 });

  const { data: services, error: servicesError } = await supabase
    .from("servicios")
    .select("id, precio, duracion")
    .in("id", serviceIds);
  if (servicesError) return NextResponse.json({ error: servicesError.message }, { status: 400 });
  if (!services || services.length !== serviceIds.length) {
    return NextResponse.json({ error: "Uno de los servicios seleccionados ya no existe" }, { status: 400 });
  }

  const duration = services.reduce((sum, service) => sum + Number(service.duracion || 0), 0);

  const nextIds = new Set(serviceIds);
  const servicesChanged = serviceIds.some((serviceId) => !currentIds.has(serviceId)) || [...currentIds].some((serviceId) => !nextIds.has(serviceId));
  // El precio acordado se respeta: solo los servicios nuevos usan el precio de hoy.
  const agreed = new Map((currentDetails || []).map((detail) => [detail.id_servicio, Number(detail.subtotal)]));
  const total = servicesChanged && (currentIds.size > 0 || serviceIds[0] !== existing.id_servicio || serviceIds.length > 1)
    ? services.reduce((sum, service) => sum + (agreed.get(service.id) ?? Number(service.precio)), 0)
    : Number(existing.total);

  const scheduleChanged = fecha !== existing.fecha
    || horaInicio !== existing.hora_inicio
    || idEmpleado !== (existing.id_empleado ?? null);
  const reactivated = existing.estado === "cancelada" && estado !== "cancelada";

  // Hora de finalización: se respeta la enviada; si cambió el horario se
  // calcula a partir de la duración total de los servicios.
  let horaFin = existing.hora_fin;
  if (typeof body.hora_fin === "string" && body.hora_fin) {
    const endMinutes = toMinutes(body.hora_fin);
    if (endMinutes === null || endMinutes <= startMinutes) {
      return NextResponse.json({ error: "La hora de finalización debe ser posterior a la hora de inicio" }, { status: 400 });
    }
    horaFin = body.hora_fin;
  } else if ((scheduleChanged || servicesChanged) && duration > 0) {
    horaFin = toHHMM(startMinutes + duration);
  }

  // Valida la disponibilidad del trabajador cuando se modifica el horario,
  // la cita termina más tarde (por ejemplo, con más servicios) o se reactiva.
  const seAlarga = estado !== "cancelada" && (toMinutes(horaFin) ?? 0) > (toMinutes(existing.hora_fin) ?? 0);
  if (scheduleChanged || seAlarga || reactivated) {
    const { error: conflictError, conflict } = await findEmpleadoConflict(supabase, {
      citaId: id,
      idEmpleado,
      fecha,
      horaInicio,
      horaFin,
    });
    if (conflictError) return NextResponse.json({ error: conflictError }, { status: 400 });
    if (conflict) return NextResponse.json({ error: conflictMessage(conflict) }, { status: 409 });
  }

  // Primero se agregan los servicios nuevos: si falla, la cita queda como estaba.
  const removed = [...currentIds].filter((serviceId) => !nextIds.has(serviceId));
  const added = services.filter((service) => !currentIds.has(service.id));
  if (added.length > 0) {
    const { error: insertError } = await supabase.from("cita_detalles").insert(
      added.map((service) => ({ id_cita: id, id_servicio: service.id, cantidad: 1, precio_unitario: Number(service.precio), subtotal: Number(service.precio) })),
    );
    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 400 });
  }

  const { data: updated, error: updateError } = await supabase
    .from("citas")
    .update({
      id_cliente: idCliente,
      id_empleado: idEmpleado,
      id_servicio: serviceIds[0],
      fecha,
      hora_inicio: horaInicio,
      hora_fin: horaFin,
      estado,
      notas,
      total,
      nombre_invitado: finalNombreInvitado,
      telefono_invitado: finalTelefonoInvitado,
    })
    .eq("id", id)
    .select(citasSelect(rol))
    .single();
  if (updateError) {
    if (added.length > 0) await supabase.from("cita_detalles").delete().eq("id_cita", id).in("id_servicio", added.map((service) => service.id));
    return NextResponse.json({ error: updateError.message }, { status: 400 });
  }

  if (removed.length > 0) {
    const { error: removeError } = await supabase.from("cita_detalles").delete().eq("id_cita", id).in("id_servicio", removed);
    if (removeError) return NextResponse.json({ error: removeError.message }, { status: 400 });
  }

  return NextResponse.json({ data: updated });
}


export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireEmployeeRequest(request, STAFF);
  if ("error" in session) return session.error;
  const supabase = createSupabaseAdminClient();
  const { id } = await params;

  const { data: existing, error: findError } = await supabase.from("citas").select("id, estado").eq("id", id).maybeSingle();
  if (findError) return NextResponse.json({ error: findError.message }, { status: 400 });
  if (!existing) return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });
  if (existing.estado === "completada" || existing.estado === "en_progreso") {
    return NextResponse.json({ error: "Una cita en curso o completada no se puede eliminar. Cancélala en su lugar." }, { status: 409 });
  }

  const pago = await citaPagada(supabase, id);
  if (pago.error) return NextResponse.json({ error: pago.error }, { status: 400 });
  if (pago.pagada) return NextResponse.json({ error: CITA_PAGADA }, { status: 409 });

  const { error: detailsError } = await supabase.from("cita_detalles").delete().eq("id_cita", id);
  if (detailsError) return NextResponse.json({ error: detailsError.message }, { status: 400 });

  const { error: deleteError } = await supabase.from("citas").delete().eq("id", id);
  if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 400 });

  return NextResponse.json({ data: { id } });
}
