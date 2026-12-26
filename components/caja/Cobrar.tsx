"use client";

import { Plus, Printer, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { clienteDe, nombreCompleto } from "@/components/calendar/cita-utils";
import { Aviso, Campo, Ola } from "@/components/ui/piezas";
import { Panel } from "@/components/ui/ventanas";
import { formatDayLabel, limaTodayKey } from "@/lib/lima-time";
import { pedir, useGuardar } from "@/lib/usar-datos";
import { formatServiceName, formatTime, horaDe, soles } from "@/lib/utils";
import { ComprobanteDe } from "./Comprobante";
import { aMonto, calcularCobro, METODOS, nombreMetodo, urlDia, type CajaDia, type Movimiento, type PorCobrar, type Promo } from "./tipos";

export default function Cobrar({ cita, promociones, onClose, onCobrado }: { cita: PorCobrar; promociones: Promo[]; onClose: () => void; onCobrado: () => void }) {
  const hoy = limaTodayKey();
  const [metodo, setMetodo] = useState("efectivo");
  const [promo, setPromo] = useState("");
  const [descuento, setDescuento] = useState("");
  const [tipo, setTipo] = useState<"monto_fijo" | "porcentaje">("monto_fijo");
  const [extras, setExtras] = useState<{ id: string; concepto: string; monto: string }[]>([]);
  const [listo, setListo] = useState<{ total: number; mov: Movimiento | null } | null>(null);
  const [ticket, setTicket] = useState(false);
  const { ocupado, error, guardar } = useGuardar();

  const nombre = clienteDe(cita), precio = Number(cita.total);
  const vigentes = promociones.filter((p) => (!p.fecha_inicio || p.fecha_inicio <= hoy) && (!p.fecha_fin || p.fecha_fin >= hoy));
  const rebaja = descuento.trim() ? aMonto(descuento) : 0;
  const montos = extras.map((e) => aMonto(e.monto));
  const cuenta = calcularCobro({ precio, adicionales: montos.map((m) => m || 0), promo: Number(vigentes.find((p) => p.id === promo)?.descuento || 0), descuento: rebaja || 0, tipo });
  const problema = Number.isNaN(rebaja) ? "Escribe el descuento como un monto, por ejemplo 10 o 10.50" : cuenta.excede ? "El descuento no puede ser mayor que el precio de la cita" : "";
  const extrasMal = extras.some((e, i) => !e.concepto.trim() || !(montos[i] > 0));

  const buscarPago = async () => (await pedir<CajaDia>(urlDia(limaTodayKey()))).movimientos.find((m) => m.pago?.id_cita === cita.id) || null;
  const cobrar = () => {
    if (problema || extrasMal) return;
    void guardar(async () => {
      let total: number;
      try {
        const { data } = await pedir<{ data: { total: number } }>("/api/caja", "POST", {
          id_cita: cita.id, metodo_pago: metodo, descuento_manual: rebaja, tipo_descuento: tipo, id_promocion: promo || null,
          adicionales: extras.map((e, i) => ({ concepto: e.concepto.trim(), monto: montos[i] })),
        });
        total = Number(data.total);
      } catch (fallo) {
        // Si se cortó la conexión, el cobro pudo quedar registrado: se comprueba antes de dejar repetirlo.
        let hecho: Movimiento | null;
        try { hecho = await buscarPago(); } catch { throw new Error("No pudimos confirmar si el cobro se registró. No repitas el cobro hasta ver en la caja si ya quedó."); }
        if (!hecho) throw fallo;
        setListo({ total: Number(hecho.pago!.total), mov: hecho }); onCobrado(); return;
      }
      setListo({ total, mov: await buscarPago().catch(() => null) });
      onCobrado();
    });
  };

  if (ticket && listo?.mov) return <ComprobanteDe mov={listo.mov} onClose={() => setTicket(false)} />;
  if (listo) return (
    <Panel titulo="Cobro registrado" onClose={onClose} pie={<>
      <button type="button" className="btn btn-pri btn-alto w-full" disabled={!listo.mov} onClick={() => setTicket(true)}><Printer size={18} strokeWidth={1.6} />Ver comprobante</button>
      <Link href={cita.id_cliente ? `/dashboard/citas?cliente=${cita.id_cliente}` : "/dashboard/citas"} className="btn btn-sec w-full">Agendar su próxima cita</Link>
      <button type="button" className="btn btn-sec w-full" onClick={onClose}>Volver a la caja</button>
    </>}>
      <div role="status" className="flex flex-1 flex-col justify-center gap-5 overflow-hidden text-center"><Ola alto={28} /><p className="font-titulo text-[56px] leading-none">{soles(listo.total)}</p><p className="texto !text-[17px]">{nombre} pagó con {nombreMetodo(listo.mov?.metodo_pago || metodo)}{listo.mov && ` a las ${horaDe(listo.mov.created_at)}`}</p></div>
    </Panel>
  );

  return (
    <Panel titulo={`Cobrar a ${nombre}`} sub={`${cita.fecha === hoy ? "Hoy" : formatDayLabel(cita.fecha)}, ${formatTime(cita.hora_inicio)}${cita.empleados ? `, con ${nombreCompleto(cita.empleados)}` : ""}`} onClose={onClose} onSubmit={cobrar} ocupado={ocupado} pie={<>
      <div aria-live="polite" className="flex items-baseline justify-between tabular-nums"><span>Total</span><strong className="text-[30px] font-semibold leading-tight">{soles(problema ? precio : cuenta.total)}</strong></div>
      <button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado || Boolean(problema)}>{ocupado ? "Cobrando…" : `Cobrar ${soles(problema ? precio : cuenta.total)} con ${nombreMetodo(metodo)}`}</button>
      <p className="chico text-center">Después del cobro, la cita ya no se podrá cambiar.</p>
    </>}>
      {error && <Aviso tipo="mal" titulo="No se registró el cobro">{error}</Aviso>}
      {cita.fecha > hoy && <Aviso tipo="ojo" titulo="Esta cita todavía no llega">Al cobrarla quedará como atendida.</Aviso>}
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-base">
        {(cita.cita_detalles?.length ? cita.cita_detalles.map((d) => formatServiceName(d.servicios?.nombre)) : [formatServiceName(cita.servicios?.nombre) || "Servicio"]).map((s, i) => <li key={i} className="flex justify-between gap-3"><span>{s}</span>{i === 0 && <span className="tabular-nums">{soles(precio)}</span>}</li>)}
      </ul>
      <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
        <legend className="sr-only">Adicionales</legend>
        {extras.map((e, i) => <div key={e.id} className="flex items-end gap-2">
          <Campo etiqueta="Adicional" className="flex-1"><input required maxLength={120} autoFocus placeholder="Por ejemplo, decoración" value={e.concepto} onChange={(ev) => setExtras(extras.map((x) => (x.id === e.id ? { ...x, concepto: ev.target.value } : x)))} /></Campo>
          <Campo etiqueta="S/" className="w-24"><input required inputMode="decimal" pattern="\d{1,8}([.,]\d{1,2})?" title="Un monto, por ejemplo 15 o 15.50" placeholder="0.00" value={e.monto} onChange={(ev) => setExtras(extras.map((x) => (x.id === e.id ? { ...x, monto: ev.target.value } : x)))} /></Campo>
          <button type="button" className="btn-icono" aria-label={`Quitar ${e.concepto || `adicional ${i + 1}`}`} onClick={() => setExtras(extras.filter((x) => x.id !== e.id))}><X size={18} strokeWidth={1.6} /></button>
        </div>)}
        {extras.length < 20 && <button type="button" className="btn btn-sec self-start" onClick={() => setExtras([...extras, { id: crypto.randomUUID(), concepto: "", monto: "" }])}><Plus size={18} strokeWidth={1.6} />Agregar adicional</button>}
      </fieldset>
      {vigentes.length > 0 && <Campo etiqueta="Promoción"><select value={promo} onChange={(e) => setPromo(e.target.value)}><option value="">Sin promoción</option>{vigentes.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({Number(p.descuento)} %)</option>)}</select></Campo>}
      <div className="flex items-start gap-2">
        <Campo etiqueta="Descuento" className="flex-1" error={problema || undefined}><input inputMode="decimal" placeholder="0.00" value={descuento} onChange={(e) => setDescuento(e.target.value)} /></Campo>
        <div role="group" aria-label="Tipo de descuento" className="mt-[27px] flex gap-2">{([["monto_fijo", "S/", "En soles"], ["porcentaje", "%", "En porcentaje"]] as const).map(([id, signo, etiqueta]) => <button key={id} type="button" aria-label={etiqueta} aria-pressed={tipo === id} onClick={() => setTipo(id)} className="elegible min-w-[52px]">{signo}</button>)}</div>
      </div>
      {cuenta.rebaja > 0 && !problema && <p className="texto -mt-3">Se descuentan {soles(cuenta.rebaja)} del precio de la cita.</p>}
      <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="etiqueta">¿Cómo paga?</legend>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">{METODOS.map(([id, texto]) => <button key={id} type="button" aria-pressed={metodo === id} onClick={() => setMetodo(id)} className="elegible">{texto}</button>)}</div>
      </fieldset>
    </Panel>
  );
}
