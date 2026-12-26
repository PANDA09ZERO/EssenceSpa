import { NextRequest, NextResponse } from "next/server";
import { isUuid } from "@/lib/api-input";
import { isValidDateKey } from "@/lib/lima-time";
import { requireEmployeeRequest, STAFF } from "@/lib/employee-api-auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { conflictMessage, findEmpleadoConflict, toHHMM, toMinutes } from "@/lib/cita-conflicts";
import { citasSelect } from "@/lib/citas-access";


export async function GET(request: NextRequest) {
  const session = await requireEmployeeRequest(request);
  if ("error" in session) return session.error;
  const { rol, id: empleadoId } = session.employee;
  const { searchParams } = request.nextUrl;
  const supabase = createSupabaseAdminClient();

  // Supabase entrega como máximo 1000 filas por consulta: se lee por páginas.
  const data: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    let query = supabase.from("citas").select(citasSelect(rol)).order("fecha", { ascending: true }).order("hora_inicio", { ascending: true }).order("id");
    // Quien atiende solo ve sus propias citas.
    if (!STAFF.roles.includes(rol)) query = query.eq("id_empleado", empleadoId);
    const desde = searchParams.get("desde");
    const hasta = searchParams.get("hasta");
    const cliente = searchParams.get("cliente");
    if (isValidDateKey(desde)) query = query.gte("fecha", desde);
    if (isValidDateKey(hasta)) query = query.lte("fecha", hasta);
    if (isUuid(cliente)) query = query.eq("id_cliente", cliente);
    const { data: page, error } = await query.range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    data.push(...page);
    if (page.length < 1000) break;
  }
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const session = await requireEmployeeRequest(request, STAFF);
  if ("error" in session) return session.error;
  const supabase = createSupabaseAdminClient();
  let body: Record<string, any>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es válido" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "El cuerpo de la solicitud no es válido" }, { status: 400 });
  const serviceIds = Array.isArray(body.servicios)
    ? [...new Set(body.servicios.filter((id: unknown): id is string => typeof id === "string"))]
    : typeof body.id_servicio === "string" ? [body.id_servicio] : [];
  const idCliente = typeof body.id_cliente === "string" && body.id_cliente ? body.id_cliente : null;
  const nombreInvitado = typeof body.nombre_invitado === "string" ? body.nombre_invitado.trim().slice(0, 120) : "";
  const telefonoInvitado = typeof body.telefono_invitado === "string" ? body.telefono_invitado.trim().slice(0, 40) : "";
  if ((!idCliente && !nombreInvitado) || !body.fecha || !body.hora_inicio || serviceIds.length === 0) {
    return NextResponse.json({ error: "Cliente o invitado, fecha, hora y al menos un servicio son obligatorios" }, { status: 400 });
  }

  if (!isValidDateKey(body.fecha)) return NextResponse.json({ error: "La fecha no es válida" }, { status: 400 });
  if (serviceIds.length > 20) return NextResponse.json({ error: "Demasiados servicios en una cita" }, { status: 400 });
  const startMinutes = toMinutes(body.hora_inicio);
  if (startMinutes === null) return NextResponse.json({ error: "La hora de inicio no es válida" }, { status: 400 });

  const { data: services, error: servicesError } = await supabase.from("servicios").select("id, precio, duracion").in("id", serviceIds).eq("estado", "activo");
  if (servicesError) return NextResponse.json({ error: servicesError.message }, { status: 400 });
  if (!services || services.length !== serviceIds.length) return NextResponse.json({ error: "Uno de los servicios no está disponible" }, { status: 400 });

  const total = services.reduce((sum, service) => sum + Number(service.precio), 0);
  const duration = services.reduce((sum, service) => sum + Number(service.duracion || 0), 0);
  const horaFin = duration > 0 ? toHHMM(startMinutes + duration) : null;
  const finalHoraFin = horaFin || (typeof body.hora_fin === "string" && toMinutes(body.hora_fin) !== null ? body.hora_fin : null);
  const idEmpleado = typeof body.id_empleado === "string" && body.id_empleado ? body.id_empleado : null;

  // Valida que el trabajador no tenga otra cita en el mismo horario.
  const { error: conflictError, conflict } = await findEmpleadoConflict(supabase, {
    idEmpleado,
    fecha: body.fecha,
    horaInicio: body.hora_inicio,
    horaFin: finalHoraFin,
  });
  if (conflictError) return NextResponse.json({ error: conflictError }, { status: 400 });
  if (conflict) return NextResponse.json({ error: conflictMessage(conflict) }, { status: 409 });

  const { data, error } = await supabase.from("citas").insert([{
    id_cliente: idCliente,
    id_empleado: idEmpleado,
    id_servicio: serviceIds[0],
    fecha: body.fecha,
    hora_inicio: body.hora_inicio,
    hora_fin: finalHoraFin,
    estado: "pendiente",
    notas: typeof body.notas === "string" && body.notas.trim() ? body.notas.trim().slice(0, 1000) : null,
    total,
    nombre_invitado: idCliente ? null : nombreInvitado || null,
    telefono_invitado: idCliente ? null : telefonoInvitado || null,
  }]).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const { error: detailsError } = await supabase.from("cita_detalles").insert(services.map((service) => ({
    id_cita: data.id,
    id_servicio: service.id,
    cantidad: 1,
    precio_unitario: Number(service.precio),
    subtotal: Number(service.precio),
  })));
  if (detailsError) {
    await supabase.from("citas").delete().eq("id", data.id);
    return NextResponse.json({ error: detailsError.message }, { status: 400 });
  }
  return NextResponse.json({ data });
}
