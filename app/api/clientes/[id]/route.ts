import { NextRequest, NextResponse } from "next/server";
import { requireEmployeeRequest, STAFF } from "@/lib/employee-api-auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { isUuid, readJsonObject } from "@/lib/api-input";
import { clienteFromBody } from "../cliente-input";

type RouteContext = { params: Promise<{ id: string }> };
const COLUMNS = "id, nombre, apellido, telefono, email, fecha_nacimiento, created_at";
const noExiste = () => NextResponse.json({ error: "No se encontró el cliente" }, { status: 404 });

export async function GET(request: NextRequest, { params }: RouteContext) {
  const session = await requireEmployeeRequest(request, STAFF);
  if ("error" in session) return session.error;
  const { id } = await params;
  if (!isUuid(id)) return noExiste();
  const { data, error } = await createSupabaseAdminClient().from("clientes").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return data ? NextResponse.json({ data }) : noExiste();
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await requireEmployeeRequest(request, STAFF);
  if ("error" in session) return session.error;
  const { id } = await params;
  if (!isUuid(id)) return noExiste();
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "El cuerpo de la solicitud no es válido" }, { status: 400 });
  const cliente = clienteFromBody(body);
  if ("error" in cliente) return NextResponse.json({ error: cliente.error }, { status: 400 });

  const { data, error } = await createSupabaseAdminClient().from("clientes").update(cliente.value).eq("id", id).select(COLUMNS).maybeSingle();
  if (error?.code === "23505") return NextResponse.json({ error: "Otro cliente ya tiene ese correo" }, { status: 409 });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return data ? NextResponse.json({ data }) : noExiste();
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const session = await requireEmployeeRequest(request, STAFF);
  if ("error" in session) return session.error;
  const { id } = await params;
  if (!isUuid(id)) return noExiste();
  const supabase = createSupabaseAdminClient();

  // Borrar un cliente borra en cascada todas sus citas: solo se permite sin historial.
  const { count, error: citasError } = await supabase.from("citas").select("id", { count: "exact", head: true }).eq("id_cliente", id);
  if (citasError) return NextResponse.json({ error: citasError.message }, { status: 400 });
  if (count) {
    return NextResponse.json({ error: `Tiene ${count} ${count === 1 ? "cita registrada" : "citas registradas"} y se perderían. Puedes corregir sus datos cuando quieras.` }, { status: 409 });
  }
  const { error } = await supabase.from("clientes").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
