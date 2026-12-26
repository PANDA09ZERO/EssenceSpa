"use client";

import { ChevronRight, Lock, Minus, Printer } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CierrePanel, { Datos } from "@/components/caja/CierrePanel";
import Cobrar from "@/components/caja/Cobrar";
import { clientePago, ComprobanteDe, lineasPago } from "@/components/caja/Comprobante";
import { aMonto, METODOS, nombreMetodo, totalesDe, urlDia, type CajaDia, type Movimiento, type PorCobrar } from "@/components/caja/tipos";
import { clienteDe, minutos, nombreCompleto } from "@/components/calendar/cita-utils";
import { buildWorkerColors } from "@/components/calendar/worker-colors";
import type { Opciones } from "@/components/calendar/types";
import { avisar, Aviso, Campo, Cargando, Encabezado, Mensaje, NoCargo, Una } from "@/components/ui/piezas";
import { Panel } from "@/components/ui/ventanas";
import { addDaysKey, formatDayLabel, formatShortDay, isValidDateKey, limaDateKey, limaTodayKey } from "@/lib/lima-time";
import { pedir, useAhora, useDatos, useGuardar } from "@/lib/usar-datos";
import { cn, formatServiceName, formatTime, horaDe, soles } from "@/lib/utils";

type Ventana = { cobrar: PorCobrar } | { mov: Movimiento } | "egreso" | "cierre" | null;
const serviciosPorCobrar = (c: PorCobrar) => (c.cita_detalles?.length ? c.cita_detalles : [c]).map((d) => formatServiceName(d.servicios?.nombre)).filter(Boolean).join(", ");

export default function CajaPage() {
  const { hoy } = useAhora(() => void recargar());
  const [fecha, setFecha] = useState(limaTodayKey);
  const { datos, error, cargando, recargar } = useDatos<CajaDia>(urlDia(fecha));
  const opciones = useDatos<Opciones>("/api/citas/opciones");
  const colorFor = useMemo(() => buildWorkerColors([], opciones.datos?.empleados), [opciones.datos]);
  const [ventana, setVentana] = useState<Ventana>(null);
  const [pedida, setPedida] = useState<string | null>(null);

  // Enlaces de otras pantallas: ?cita= abre el cobro y ?fecha=&cierre=1 abre un cierre anterior.
  useEffect(() => {
    const url = new URLSearchParams(window.location.search);
    const dia = url.get("fecha");
    if (isValidDateKey(dia)) setFecha(dia);
    if (url.get("cierre")) setVentana("cierre");
    setPedida(url.get("cita"));
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }, []);
  useEffect(() => {
    if (!pedida || !datos) return;
    const cita = datos.citas.find((c) => c.id === pedida);
    setPedida(null);
    if (cita && Number(cita.total) > 0) setVentana({ cobrar: cita });
    else avisar("Esa cita ya está cobrada o no tiene precio");
  }, [pedida, datos]);

  const movimientos = datos?.movimientos || [], cierre = datos?.cierres[0] || null, esHoy = fecha === hoy;
  const t = totalesDe(movimientos);
  const porCobrar = (datos?.citas || []).filter((c) => Number(c.total) > 0).sort((a, b) => a.fecha.localeCompare(b.fecha) || minutos(a.hora_inicio) - minutos(b.hora_inicio));
  const delDia = porCobrar.filter((c) => c.fecha === fecha), atrasadas = porCobrar.filter((c) => c.fecha < fecha).reverse();
  const cobroListo = ventana && typeof ventana === "object" && "cobrar" in ventana ? ventana.cobrar : null;

  const fila = (c: PorCobrar) => <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
    <Una nombre={nombreCompleto(c.empleados)} color={colorFor(c.id_empleado)} ancho={28} />
    <div className="min-w-0 flex-[1_1_140px]"><p className="text-base font-semibold [overflow-wrap:anywhere]">{clienteDe(c)}</p><p className="chico">{serviciosPorCobrar(c)}, {c.estado === "en_progreso" ? "en atención" : `${c.fecha === fecha ? "" : `${formatShortDay(c.fecha)}, `}${formatTime(c.hora_inicio)}`}</p></div>
    <span className="ml-auto tabular-nums">{soles(c.total)}</span>
    <button type="button" className={cn("btn px-3.5", c.estado === "en_progreso" || c.estado === "completada" ? "btn-pri" : "btn-sec")} aria-label={`Cobrar a ${clienteDe(c)}`} onClick={() => setVentana({ cobrar: c })}>Cobrar</button>
  </li>;

  return <>
    <Encabezado titulo="Caja" sub={formatDayLabel(fecha)}>
      {esHoy && <button type="button" className="btn btn-sec max-md:px-3" onClick={() => setVentana("egreso")}><Minus size={18} strokeWidth={1.6} />Registrar egreso</button>}
      {datos?.cierresDisponibles && <button type="button" className="btn btn-sec" onClick={() => setVentana("cierre")}><Lock size={18} strokeWidth={1.6} />{cierre ? "Ver cierre" : "Cerrar caja"}</button>}
    </Encabezado>
    <div className="flex flex-wrap items-center gap-2">
      {[[hoy, "Hoy"], [addDaysKey(hoy, -1), "Ayer"]].map(([dia, texto]) => <button key={dia} type="button" aria-pressed={fecha === dia} onClick={() => setFecha(dia)} className="elegible min-h-11 px-4 aria-pressed:border-tinta aria-pressed:bg-tinta">{texto}</button>)}
      <Campo etiqueta="Ver otro día" oculta><input type="date" max={hoy} value={fecha} className="!min-h-11 !w-[158px]" onChange={(e) => { if (isValidDateKey(e.target.value)) setFecha(e.target.value); }} /></Campo>
      <Link href="/dashboard/caja/cierres" className="btn btn-link">Cierres anteriores</Link>
    </div>
    {cargando ? <Cargando /> : !datos ? <NoCargo titulo="No se pudo cargar la caja" onRetry={recargar}>{error} No repitas un cobro hasta ver aquí si ya quedó registrado.</NoCargo> : <>
      {error && <Aviso tipo="ojo" titulo="No se pudo actualizar la caja">Ves los datos de hace un momento. No repitas un cobro hasta ver aquí si ya quedó registrado.</Aviso>}
      {cierre && <Aviso titulo="La caja de este día ya está cerrada">Si registras algo más, tendrás que reabrirla y volver a cerrarla.</Aviso>}
      <section aria-label="Resumen del día" className="tarjeta flex flex-wrap items-end gap-4 px-4 py-5 md:gap-10 md:px-7 md:py-6">
        <div className="flex-[1_1_100%] md:flex-[1_1_220px]"><p className="chico">{esHoy ? "Queda hoy" : "Quedó"}</p><p className="text-4xl font-semibold leading-[1.1] tabular-nums md:text-[42px]">{soles(t.entro - t.salio)}</p></div>
        {([["Entró", t.entro], ["Salió", t.salio]] as const).map(([titulo, monto]) => <div key={titulo} className="flex-[1_1_110px]"><p className="chico">{titulo}</p><p className="text-xl font-semibold tabular-nums">{soles(monto)}</p></div>)}
      </section>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-12">
        <section className="min-w-0 lg:flex-[1_1_400px]">
          <h2 className="titulo-2 mb-2.5">Por cobrar</h2>
          {delDia.length ? <ul className="lista">{delDia.map(fila)}</ul> : <p className="texto border-t border-borde py-4">{esHoy ? "No queda nada por cobrar de hoy." : "Todo lo de ese día está cobrado."}</p>}
          {atrasadas.length > 0 && <details className="border-t border-borde"><summary className="flex min-h-12 cursor-pointer items-center gap-2 font-medium"><ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} className="transition-transform duration-150 [[open]>summary>&]:rotate-90" />Citas anteriores sin cobrar ({atrasadas.length})</summary><p className="chico mb-2">Si la persona no vino, cancela la cita desde la agenda.</p><ul className="lista">{atrasadas.map(fila)}</ul></details>}
        </section>
        <section className="min-w-0 lg:flex-[1_1_400px]">
          <h2 className="titulo-2 mb-2.5">Movimientos</h2>
          {movimientos.length ? <ul className="lista">{movimientos.map((m) => <li key={m.id}><button type="button" onClick={() => setVentana({ mov: m })} className="flex min-h-16 w-full items-center gap-3.5 py-2 text-left"><span className="chico w-[76px] flex-none tabular-nums">{horaDe(m.created_at)}</span><span className="min-w-0 flex-1"><span className="block text-base font-semibold [overflow-wrap:anywhere]">{clientePago(m) || m.concepto}</span><span className="chico">{m.pago ? `${lineasPago(m.pago)[0].nombre}, ${nombreMetodo(m.metodo_pago)}` : `${m.tipo === "egreso" ? "Pagado" : "Recibido"} con ${nombreMetodo(m.metodo_pago)}`}</span></span><span className={cn("whitespace-nowrap text-base font-semibold tabular-nums", m.tipo === "egreso" && "text-vino")}>{m.tipo === "egreso" && "− "}{soles(m.monto)}</span><ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} className="flex-none" /></button></li>)}</ul>
            : <div className="border-t border-borde"><Mensaje titulo="Sin movimientos">{esHoy ? "Los cobros y egresos de hoy aparecerán aquí." : "Ese día no se registró nada."}</Mensaje></div>}
        </section>
      </div>
    </>}
    {cobroListo && <Cobrar key={cobroListo.id} cita={cobroListo} promociones={datos?.promociones || []} onClose={() => setVentana(null)} onCobrado={() => void recargar()} />}
    {ventana && typeof ventana === "object" && "mov" in ventana && <Detalle mov={ventana.mov} onClose={() => setVentana(null)} />}
    {ventana === "egreso" && <Egreso onClose={() => setVentana(null)} onSaved={() => { setVentana(null); void recargar(); }} />}
    {ventana === "cierre" && datos && <CierrePanel key={cierre?.id || "abierta"} fecha={fecha} movimientos={movimientos} cierre={cierre} onClose={() => setVentana(null)} onCambio={() => void recargar()} />}
  </>;
}

function Detalle({ mov, onClose }: { mov: Movimiento; onClose: () => void }) {
  const [ticket, setTicket] = useState(false);
  const pago = mov.pago;
  if (ticket) return <ComprobanteDe mov={mov} onClose={() => setTicket(false)} />;
  return (
    <Panel titulo={pago ? `Cobro a ${clientePago(mov) || "una cita eliminada"}` : mov.concepto} sub={`${formatDayLabel(limaDateKey(mov.created_at))}, ${horaDe(mov.created_at)}`} onClose={onClose} pie={pago && <button type="button" className="btn btn-pri btn-alto w-full" onClick={() => setTicket(true)}><Printer size={18} strokeWidth={1.6} />Ver comprobante</button>}>
      {pago && <Datos filas={[...lineasPago(pago).map((l, i): [string, string] => [l.nombre + "\u200b".repeat(i), soles(l.monto)]), ["Descuento", Number(pago.descuento) ? `− ${soles(pago.descuento)}` : "Ninguno"]]} />}
      <div className="flex items-baseline justify-between border-y border-borde py-4 tabular-nums"><span className="text-base">{mov.tipo === "egreso" ? "Salió" : "Total"}</span><strong className={cn("text-[26px] font-semibold leading-tight", mov.tipo === "egreso" && "text-vino")}>{soles(mov.monto)}</strong></div>
      <Datos filas={[
        ["Se pagó con", nombreMetodo(mov.metodo_pago)],
        ...(pago?.cita?.empleados ? [["Atendió", nombreCompleto(pago.cita.empleados)] as [string, string]] : []),
        ...(pago?.cita ? [["Cita", `${formatShortDay(pago.cita.fecha)}, ${formatTime(pago.cita.hora_inicio)}`] as [string, string]] : []),
        ...(mov.referencia ? [["Operación", mov.referencia] as [string, string]] : []),
        ...(mov.observaciones ? [["Nota", mov.observaciones] as [string, string]] : []),
      ]} />
    </Panel>
  );
}

function Egreso({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ concepto: "", monto: "", metodo_pago: "efectivo", referencia: "", observaciones: "" });
  const { ocupado, error, setError, guardar } = useGuardar();
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const enviar = () => {
    const monto = aMonto(f.monto);
    if (!(monto > 0)) return setError("Escribe un monto mayor que cero, por ejemplo 22.50.");
    void guardar(async () => { await pedir("/api/caja", "POST", { ...f, tipo: "egreso", monto, referencia: f.referencia.trim() || null, observaciones: f.observaciones.trim() || null }); avisar(`Egreso guardado: ${soles(monto)}`); onSaved(); });
  };
  return (
    <Panel titulo="Registrar egreso" sub="Dinero que sale de la caja" onClose={onClose} onSubmit={enviar} ocupado={ocupado} pie={<button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar egreso"}</button>}>
      {error && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>}
      <Campo etiqueta="¿En qué se gastó? *"><input required maxLength={160} placeholder="Por ejemplo, compra de algodón" {...campo("concepto")} /></Campo>
      <Campo etiqueta="Monto (S/) *"><input required inputMode="decimal" placeholder="0.00" {...campo("monto")} /></Campo>
      <Campo etiqueta="¿Cómo se pagó? *"><select {...campo("metodo_pago")}>{METODOS.map(([id, texto]) => <option key={id} value={id}>{texto}</option>)}</select></Campo>
      <Campo etiqueta="Número de operación" ayuda="Si pagaste con Yape, Plin o transferencia"><input maxLength={80} {...campo("referencia")} /></Campo>
      <Campo etiqueta="Nota"><textarea maxLength={500} {...campo("observaciones")} /></Campo>
    </Panel>
  );
}
