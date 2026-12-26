import { NextRequest, NextResponse } from "next/server";
import { requireEmployeeRequest, STAFF } from "@/lib/employee-api-auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { optionalText, readJsonObject } from "@/lib/api-input";
import { clienteFromBody } from "./cliente-input";

export async function GET(request: NextRequest) {
  const session = await requireEmployeeRequest(request, STAFF);
  if ("error" in session) return session.error;

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("clientes").select("id, nombre, apellido, telefono, email").order("nombre", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const session = await requireEmployeeRequest(request, STAFF);
  if ("error" in session) return session.error;

  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "El cuerpo de la solicitud no es válido" }, { status: 400 });

  const cliente = clienteFromBody(body);
  if ("error" in cliente) return NextResponse.json({ error: cliente.error }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("clientes").insert([{ ...cliente.value, direccion: optionalText(body.direccion, 240) }]).select("id, nombre, apellido, telefono, email").single();
  if (error?.code === "23505") return NextResponse.json({ error: "Otro cliente ya tiene ese correo" }, { status: 409 });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data });
}
