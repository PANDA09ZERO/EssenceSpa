import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { requireEmployeeRequest, STAFF } from "@/lib/employee-api-auth";
import { limaDateKey, limaTodayKey } from "@/lib/lima-time";

let adminClient: ReturnType<typeof createSupabaseAdminClient> | null = null;
const db = () => (adminClient ??= createSupabaseAdminClient());
const pageSize = 1000;

async function getIncomeMovements(start: string, end: string) {
  const movements: { monto: number; created_at: string }[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db()
      .from("movimientos_caja")
      .select("monto, created_at")
      .eq("tipo", "ingreso")
      .gte("created_at", start)
      .lt("created_at", end)
      .order("created_at", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    movements.push(...(data || []));
    if (!data || data.length < pageSize) break;
  }
  return movements;
}

async function getPaidAppointments(start: string, end: string) {
  const appointmentIds: string[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db()
      .from("pagos")
      .select("id_cita")
      .eq("estado", "pagado")
      .not("id_cita", "is", null)
      .gte("created_at", start)
      .lt("created_at", end)
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    appointmentIds.push(...(data || []).map((payment) => payment.id_cita).filter((id): id is string => Boolean(id)));
    if (!data || data.length < pageSize) break;
  }
  return [...new Set(appointmentIds)];
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireEmployeeRequest(request, STAFF);
    if ("error" in session) return session.error;

    // Los meses se cuentan en hora de Lima (UTC-5 todo el año).
    const [year, month, day] = limaTodayKey().split("-").map(Number);
    const monthStart = (offset: number) => new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 10);
    const currentMonth = monthStart(0);
    const start = `${monthStart(-5)}T05:00:00.000Z`;
    const end = `${monthStart(1)}T05:00:00.000Z`;

    const [movements, appointmentsResult, appointmentIds] = await Promise.all([
      getIncomeMovements(start, end),
      db()
        .from("citas")
        .select("id", { count: "exact", head: true })
        .gte("fecha", currentMonth)
        .lt("fecha", monthStart(1)),
      getPaidAppointments(start, end),
    ]);

    if (appointmentsResult.error) throw appointmentsResult.error;

    const monthlyTotals = new Map<string, number>();
    for (let offset = -5; offset <= 0; offset += 1) monthlyTotals.set(monthStart(offset).slice(0, 7), 0);
    for (const movement of movements) {
      const key = limaDateKey(movement.created_at).slice(0, 7);
      if (monthlyTotals.has(key)) monthlyTotals.set(key, (monthlyTotals.get(key) || 0) + Number(movement.monto || 0));
    }

    const serviceTotals = new Map<string, number>();
    for (let offset = 0; offset < appointmentIds.length; offset += 200) {
      const { data, error } = await db()
        .from("cita_detalles")
        .select("cantidad, servicios(nombre)")
        .in("id_cita", appointmentIds.slice(offset, offset + 200));
      if (error) throw error;
      for (const detail of data || []) {
        const service = Array.isArray(detail.servicios) ? detail.servicios[0] : detail.servicios;
        const serviceName = service?.nombre;
        if (serviceName) serviceTotals.set(serviceName, (serviceTotals.get(serviceName) || 0) + Number(detail.cantidad || 1));
      }
    }

    const totalServices = [...serviceTotals.values()].reduce((sum, count) => sum + count, 0);
    const serviciosPopulares = [...serviceTotals.entries()]
      .map(([nombre, cantidad]) => ({ nombre, cantidad, porcentaje: totalServices ? Math.round((cantidad / totalServices) * 100) : 0 }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);

    const ingresosMensuales = [...monthlyTotals.entries()].map(([mes, total]) => {
      const [year, month] = mes.split("-").map(Number);
      const date = new Date(Date.UTC(year, month - 1, 1));
      const etiqueta = new Intl.DateTimeFormat("es-PE", { month: "short", timeZone: "UTC" }).format(date).replace(".", "");
      return { mes, etiqueta, total };
    });
    const ingresosMes = monthlyTotals.get(currentMonth.slice(0, 7)) || 0;

    return NextResponse.json({
      stats: {
        ingresosMes,
        citasMes: appointmentsResult.count || 0,
        promedioDiario: ingresosMes / day,
        servicioTop: serviciosPopulares[0]?.nombre || "Sin datos",
      },
      ingresosMensuales,
      serviciosPopulares,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudieron cargar los reportes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}