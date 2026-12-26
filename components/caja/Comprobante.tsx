"use client";

import { MessageCircle } from "lucide-react";
import { nombreCompleto } from "@/components/calendar/cita-utils";
import { Cargando, NoCargo } from "@/components/ui/piezas";
import { Panel } from "@/components/ui/ventanas";
import { limaDateKey } from "@/lib/lima-time";
import { useDatos } from "@/lib/usar-datos";
import { formatServiceName, horaDe, soles, whatsapp } from "@/lib/utils";
import Ticket, { Corte, Linea } from "./Ticket";
import { nombreMetodo, redondear, urlDia, type CajaDia, type Movimiento } from "./tipos";

export const fechaCorta = (fecha: string) => limaDateKey(fecha).split("-").reverse().join("/");
const monto = (n: number) => soles(n).slice(3);

export function clientePago(mov: Movimiento): string {
  const cita = mov.pago?.cita;
  return nombreCompleto(cita?.clientes) || cita?.nombre_invitado?.trim() || "";
}

/** Renglones de un cobro. Si el detalle de servicios no suma lo cobrado, se muestra el precio de la cita en una línea. */
export function lineasPago(pago: NonNullable<Movimiento["pago"]>) {
  const precio = redondear(Number(pago.subtotal) - pago.adicionales.reduce((t, a) => t + Number(a.monto), 0));
  const detalles = (pago.cita?.cita_detalles || []).map((d) => ({ nombre: formatServiceName(d.servicios?.nombre) || "Servicio", monto: Number(d.subtotal) }));
  const cuadra = detalles.length > 0 && Math.abs(detalles.reduce((t, d) => t + d.monto, 0) - precio) < 0.01;
  return [
    ...(cuadra ? detalles : [{ nombre: detalles.map((d) => d.nombre).join(", ") || formatServiceName(pago.cita?.servicios?.nombre) || "Servicio", monto: precio }]),
    ...pago.adicionales.map((a) => ({ nombre: a.concepto, monto: Number(a.monto) })),
  ];
}

export function ComprobanteDe({ mov, onClose }: { mov: Movimiento; onClose: () => void }) {
  const pago = mov.pago!;
  const cliente = clientePago(mov), atendio = nombreCompleto(pago.cita?.empleados);
  const chat = whatsapp(pago.cita?.clientes?.telefono || pago.cita?.telefono_invitado);
  const texto = `Hola${cliente ? `, ${cliente.split(" ")[0]}` : ""}. Este es el detalle de tu pago en Essence Spa del ${fechaCorta(mov.created_at)}: ${lineasPago(pago).map((l) => `${l.nombre}, S/ ${monto(l.monto)}`).join("; ")}.${Number(pago.descuento) ? ` Descuento, S/ ${monto(pago.descuento)}.` : ""} Total: S/ ${monto(pago.total)} con ${nombreMetodo(mov.metodo_pago)}. ¡Gracias por venir!`;
  return (
    <Ticket titulo="Comprobante" encabezado="Comprobante de pago" onClose={onClose} extra={chat && <a className="btn btn-sec w-full" href={`${chat}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer"><MessageCircle size={18} strokeWidth={1.6} />Enviar por WhatsApp</a>}>
      <Linea a="Número" b={pago.id.slice(0, 8).toUpperCase()} />
      <Linea a="Fecha" b={`${fechaCorta(mov.created_at)}, ${horaDe(mov.created_at)}`} />
      {cliente && <Linea a="Cliente" b={cliente} />}
      {atendio && <Linea a="Atendió" b={atendio} />}
      <Corte />
      {lineasPago(pago).map((l, i) => <Linea key={i} a={l.nombre} b={monto(l.monto)} />)}
      {Number(pago.descuento) > 0 && <Linea a="Descuento" b={`− ${monto(pago.descuento)}`} />}
      <Corte />
      <Linea a="Total" b={soles(pago.total)} grande />
      <Linea a="Pagó con" b={nombreMetodo(mov.metodo_pago)} />
      <Corte />
      <p className="text-center">Gracias por venir{cliente ? `, ${cliente.split(" ")[0]}` : ""}.</p>
      <p className="mt-2 text-center text-xs">Documento interno. No es boleta ni factura electrónica.</p>
    </Ticket>
  );
}

/** Comprobante de una cita ya cobrada, buscado en la caja del día en que se pagó. */
export default function Comprobante({ citaId, fechaPago, onClose }: { citaId: string; fechaPago: string; onClose: () => void }) {
  const { datos, error, cargando, recargar } = useDatos<CajaDia>(urlDia(limaDateKey(fechaPago)));
  const mov = datos?.movimientos.find((m) => m.pago?.id_cita === citaId);
  if (mov) return <ComprobanteDe mov={mov} onClose={onClose} />;
  return <Panel titulo="Comprobante" onClose={onClose}>{cargando ? <Cargando /> : <NoCargo titulo="No se encontró el cobro" onRetry={recargar}>{error || "El pago existe, pero su movimiento de caja no está en ese día."}</NoCargo>}</Panel>;
}
