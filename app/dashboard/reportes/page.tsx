"use client";

import { Cargando, Encabezado, NoCargo } from "@/components/ui/piezas";
import { formatDayLabel, formatMonth, limaTodayKey } from "@/lib/lima-time";
import { useDatos } from "@/lib/usar-datos";
import { cn, formatServiceName, soles } from "@/lib/utils";

interface Reporte {
  stats: { ingresosMes: number; citasMes: number; promedioDiario: number };
  ingresosMensuales: { mes: string; etiqueta: string; total: number }[];
  serviciosPopulares: { nombre: string; cantidad: number }[];
}

export default function ReportesPage() {
  const { datos, error, cargando, recargar } = useDatos<Reporte>("/api/reportes");
  const hoy = limaTodayKey();
  const mes = formatMonth(hoy).split(" ")[0].toLowerCase();
  if (cargando) return <><Encabezado titulo="Reportes" sub="Últimos seis meses" /><Cargando /></>;
  if (!datos) return <NoCargo titulo="No se pudieron cargar los reportes" onRetry={recargar}>{error}</NoCargo>;

  const { stats, ingresosMensuales: meses, serviciosPopulares: servicios } = datos;
  const mayor = Math.max(...meses.map((m) => m.total), 1), masPedido = servicios[0]?.cantidad || 1;
  const anterior = meses.at(-2)?.total || 0, cambio = stats.ingresosMes - anterior;
  const cifras = [
    [`Ingresos de ${mes}`, soles(stats.ingresosMes), anterior ? (cambio === 0 ? "Igual que todo el mes anterior" : `${soles(Math.abs(cambio))} ${cambio > 0 ? "más" : "menos"} que en todo el mes anterior`) : ""],
    [`Citas de ${mes}`, String(stats.citasMes), "Contando las canceladas"],
    ["Ingreso promedio por día", soles(stats.promedioDiario), `Contando los ${Number(hoy.slice(8))} días`],
  ];
  return <>
    <Encabezado titulo="Reportes" sub="Últimos seis meses" />
    <dl className="m-0 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-8">{cifras.map(([titulo, valor, nota], i) => <div key={titulo} className={cn(i === 0 && "max-md:col-span-2")}><dt className="chico">{titulo}</dt><dd className={cn("m-0 mt-1 font-titulo leading-[1.1]", i ? "text-2xl md:text-3xl" : "text-4xl md:text-[44px]")}>{valor}</dd>{nota && <dd className="chico m-0 mt-1.5">{nota}</dd>}</div>)}</dl>
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
      <section aria-labelledby="ing" className="tarjeta min-w-0 px-4 py-5 md:p-7 lg:flex-[2_1_460px]">
        <h2 id="ing" className="titulo-2">Ingresos por mes</h2><p className="texto mb-5 mt-1">En soles. {mes.charAt(0).toUpperCase() + mes.slice(1)} va hasta hoy, {formatDayLabel(hoy).split(" ").slice(1).join(" ")}</p>
        <ul className="m-0 flex h-[256px] list-none items-end gap-2 p-0 md:h-[336px] md:gap-5">{meses.map((m, i) => { const actual = i === meses.length - 1; return <li key={m.mes} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className={cn("text-xs tabular-nums md:text-[15px]", actual ? "font-semibold" : "font-medium")}>{Math.round(m.total).toLocaleString("en-US")}</span><span aria-hidden="true" className={cn("w-full max-w-[72px]", actual ? "bg-oliva" : "bg-[#CFCEBB]")} style={{ height: `${Math.max(m.total / mayor * 78, .6)}%`, borderRadius: "40% 40% 6px 6px / 24px 24px 6px 6px" }} /><span className={cn("chico", actual && "font-semibold !text-tinta")}>{m.etiqueta}</span></li>; })}</ul>
      </section>
      <section aria-labelledby="pop" className="lg:flex-[1_1_280px]">
        <h2 id="pop" className="titulo-2 mb-3">Lo que más piden</h2>
        {servicios.length ? <ol className="lista">{servicios.map((s, i) => <li key={s.nombre} className="py-3"><div className="flex justify-between gap-3"><span className={i ? "font-medium" : "font-semibold"}>{formatServiceName(s.nombre)}</span><span className="tabular-nums">{s.cantidad}</span></div><div aria-hidden="true" className="mt-2 h-1.5 rounded bg-gris"><div className={cn("h-1.5 rounded", i ? "bg-[#A7A68A]" : "bg-oliva")} style={{ width: `${s.cantidad / masPedido * 100}%` }} /></div></li>)}</ol> : <p className="texto">Cuando cobres citas, aquí verás qué servicios se piden más.</p>}
      </section>
    </div>
  </>;
}
