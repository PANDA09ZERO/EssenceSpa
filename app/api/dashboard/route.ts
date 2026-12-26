import { NextRequest, NextResponse } from "next/server";
import { authorizeEmployeeRequest } from "@/lib/employee-api-auth";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { limaDateKey, limaTodayKey } from "@/lib/lima-time";

/** Dinero de hoy y del mes, en hora de Lima. Solo administración lo ve en el inicio. */
export async function GET(request: NextRequest) {
  const denied = await authorizeEmployeeRequest(request, { roles: ["admin"], message: "Solo administración ve los ingresos del inicio" });
  if (denied) return denied;

  const supabase = createSupabaseAdminClient();
  const hoy = limaTodayKey();
  let entroHoy = 0, salioHoy = 0, ingresosMes = 0;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("movimientos_caja").select("tipo, monto, created_at")
      .gte("created_at", `${hoy.slice(0, 7)}-01T05:00:00.000Z`).order("created_at").order("id").range(from, from + 999);
    if (error) return NextResponse.json({ error: "No se pudo cargar el resumen. Inténtalo nuevamente." }, { status: 503 });
    for (const { tipo, monto, created_at } of data) {
      const esHoy = limaDateKey(created_at) === hoy;
      if (tipo === "ingreso") { ingresosMes += Number(monto); if (esHoy) entroHoy += Number(monto); }
      else if (esHoy) salioHoy += Number(monto);
    }
    if (data.length < 1000) break;
  }
  return NextResponse.json({ entroHoy, salioHoy, ingresosMes });
}
