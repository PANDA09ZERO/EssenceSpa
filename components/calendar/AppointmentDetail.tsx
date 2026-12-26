"use client";

import Link from "next/link";
import { CalendarDays, Clock3, List, MessageCircle, MessageSquare, Pencil, Phone, Printer, Wallet, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import Comprobante from "@/components/caja/Comprobante";
import { useSupabase } from "@/components/layout/SupabaseProvider";
import { avisar, Aviso, Estado, Una } from "@/components/ui/piezas";
import { Dialogo, Panel } from "@/components/ui/ventanas";
import { formatDayLabel, formatShortDay } from "@/lib/lima-time";
import { esRecepcion } from "@/lib/roles";
import { pedir, useAhora, useDatos, useGuardar } from "@/lib/usar-datos";
import { formatTime, horaDe, soles, whatsapp } from "@/lib/utils";
import AppointmentForm, { type CitaInicial } from "./AppointmentForm";
import { atiende, clienteDe, estadoDe, finDe, horarioDe, minutos, pagoDe, primerNombre, serviciosDe, telefonoDe } from "./cita-utils";
import ClienteForm from "./ClienteForm";
import QuienAtiende from "./QuienAtiende";
import type { Appointment, Opciones } from "./types";
import type { WorkerColorFn } from "./worker-colors";

function Dato({ icono: Icono, titulo, children }: { icono: LucideIcon; titulo: string; children: ReactNode }) {
  return <div className="flex items-start gap-3.5"><Icono aria-hidden="true" size={20} strokeWidth={1.6} className="mt-0.5 flex-none text-tinta-suave" /><div className="min-w-0"><p className="chico">{titulo}</p><div className="text-base [overflow-wrap:anywhere]">{children}</div></div></div>;
}

type Vista = "ver" | "editar" | "asignar" | "registrar" | "cancelar" | "eliminar" | "comprobante";

/** Panel de una cita con lo que cada rol puede hacer. El servidor vuelve a comprobar cada acción. */
export default function AppointmentDetail({ cita, opciones, colorFor, vistaInicial = "ver", onClose, onCambio, onNueva }: {
  cita: Appointment; opciones: Opciones | null; colorFor: WorkerColorFn; vistaInicial?: Vista; onClose: () => void; onCambio: () => void; onNueva?: (inicial: CitaInicial) => void;
}) {
  const { user } = useSupabase();
  const [vista, setVista] = useState<Vista>(vistaInicial);
  const { ocupado, error, setError, guardar } = useGuardar();
  const { hoy } = useAhora();
  const equipo = esRecepcion(user?.role);
  const pago = pagoDe(cita), nombre = clienteDe(cita), corto = primerNombre(nombre), telefono = telefonoDe(cita);
  const chat = whatsapp(telefono);
  const abierta = !pago && (cita.estado === "pendiente" || cita.estado === "confirmada");

  const cambiar = (cuerpo: Record<string, unknown>, aviso: string, cerrar = true) => guardar(async () => {
    await pedir(`/api/citas/${cita.id}`, "PATCH", cuerpo);
    avisar(aviso); onCambio(); if (cerrar) onClose(); else setVista("ver");
  });
  const eliminar = () => guardar(async () => { await pedir(`/api/citas/${cita.id}`, "DELETE"); avisar(`Cita eliminada: ${nombre}`); onCambio(); onClose(); });
  const volver = () => { setError(""); if (vistaInicial === "ver") setVista("ver"); else onClose(); };

  if (vista === "editar" && opciones) return <AppointmentForm cita={cita} opciones={opciones} colorFor={colorFor} onClose={volver} onSaved={() => { onCambio(); onClose(); }} />;
  if (vista === "registrar") return <ClienteForm citaId={cita.id} inicial={{ nombre: cita.nombre_invitado || "", telefono: cita.telefono_invitado }} registrados={opciones?.clientes} onClose={volver} onSaved={() => { avisar(`${nombre} ya tiene su ficha`); onCambio(); setVista("ver"); }} />;
  if (vista === "asignar" && opciones) return <Asignar cita={cita} opciones={opciones} colorFor={colorFor} ocupado={ocupado} error={error} onClose={volver} onGuardar={(id, quien) => cambiar({ id_empleado: id }, `${quien} atenderá a ${corto}`)} />;
  if (vista === "comprobante" && pago) return <Comprobante citaId={cita.id} fechaPago={pago.created_at} onClose={volver} />;

  const falloEn = (error && <Aviso tipo="mal" titulo="No se pudo completar">{error}</Aviso>) || null;
  const cobrar = <Link href={`/dashboard/caja?cita=${cita.id}`} className="btn btn-pri btn-alto w-full">Cobrar</Link>;

  return <>
    <Panel titulo={nombre} sub={formatDayLabel(cita.fecha)} onClose={onClose} ocupado={ocupado} pie={!equipo ? abierta && <>
      <button type="button" className="btn btn-pri btn-alto w-full" disabled={ocupado || cita.fecha !== hoy} onClick={() => cambiar({ estado: "en_progreso" }, `Empezaste a atender a ${corto}`)}>Empezar atención</button>
      <p className="chico text-center">{cita.fecha !== hoy ? "Podrás empezarla el día de la cita." : "Para cambiar la hora, pídelo a recepción."}</p>
    </> : <>
      {!pago && cita.estado !== "cancelada" && <div className="flex items-baseline justify-between gap-3 text-base"><span className="text-tinta-suave">Por cobrar</span><strong className="text-xl font-semibold tabular-nums">{soles(cita.total)}</strong></div>}
      {pago ? <>
        <button type="button" className="btn btn-pri btn-alto w-full" onClick={() => setVista("comprobante")}><Printer size={18} strokeWidth={1.6} />Ver comprobante</button>
        {onNueva && <button type="button" className="btn btn-sec w-full" onClick={() => onNueva({ cliente: cita.id_cliente ? { id: cita.id_cliente, nombre, telefono } : undefined, empleado: cita.id_empleado || undefined })}>Agendar su próxima cita</button>}
      </> : cita.estado === "cancelada"
        ? <button type="button" className="btn btn-pri btn-alto w-full" disabled={ocupado} onClick={() => cambiar({ estado: "pendiente" }, `La cita de ${corto} volvió a la agenda`)}>Volver a agendar</button>
        : cita.estado === "pendiente" && cita.fecha >= hoy ? <>
          <button type="button" className="btn btn-pri btn-alto w-full" disabled={ocupado} onClick={() => cambiar({ estado: "confirmada" }, `Cita confirmada: ${nombre}`)}>Marcar como confirmada</button>
          {cita.fecha === hoy && <Link href={`/dashboard/caja?cita=${cita.id}`} className="btn btn-sec w-full">Cobrar</Link>}
        </> : cobrar}
    </>}>
      <div><Estado estado={estadoDe(cita)} /></div>
      {falloEn}
      <Dato icono={Clock3} titulo="Hora"><span className="tabular-nums">{horarioDe(cita)}</span></Dato>
      <Dato icono={List} titulo={(cita.cita_detalles?.length || 0) > 1 ? "Servicios" : "Servicio"}>{serviciosDe(cita)}{equipo && !pago && <>, <span className="tabular-nums">{soles(cita.total)}</span></>}</Dato>
      {equipo && <div className="flex flex-wrap items-center gap-3.5">
        <Una nombre={atiende(cita)} color={colorFor(cita.id_empleado)} ancho={28} />
        <div className="min-w-0 flex-1"><p className="chico">{pago || cita.estado === "completada" ? "Atendió" : "Atiende"}</p><p className="text-base">{atiende(cita) || "Falta asignar a alguien"}</p></div>
        {!cita.id_empleado && abierta && <button type="button" className="btn btn-sec" onClick={() => setVista("asignar")}>Asignar</button>}
      </div>}
      {telefono && <Dato icono={Phone} titulo="Teléfono">{telefono}</Dato>}
      {pago && <Dato icono={Wallet} titulo="Pago">{soles(pago.total)} con {pago.metodo_pago}, el {formatShortDay(pago.created_at)} a las {horaDe(pago.created_at)}</Dato>}
      {(cita.notas || !equipo) && <Dato icono={MessageSquare} titulo="Nota">{cita.notas?.trim() || "Sin nota"}</Dato>}
      {!equipo && cita.id_cliente && <Anteriores cita={cita} />}
      {pago && equipo && <Aviso titulo="Esta cita ya está cobrada">Por eso no se puede cambiar ni eliminar.</Aviso>}
      {equipo && <div className="flex flex-wrap gap-2.5">
        {chat && <a href={chat} target="_blank" rel="noreferrer" className="btn btn-sec"><MessageCircle size={18} strokeWidth={1.6} />Escribir por WhatsApp</a>}
        {!pago && <button type="button" className="btn btn-sec" disabled={!opciones} onClick={() => setVista("editar")}><Pencil size={16} strokeWidth={1.6} />Cambiar cita</button>}
        {cita.id_cliente
          ? <Link href={`/dashboard/clientes/${cita.id_cliente}`} className="btn btn-sec">Ver ficha del cliente</Link>
          : <button type="button" className="btn btn-sec" onClick={() => setVista("registrar")}>Registrar como cliente</button>}
        {!pago && cita.estado === "confirmada" && cita.fecha === hoy && <button type="button" className="btn btn-sec" disabled={ocupado} onClick={() => cambiar({ estado: "en_progreso" }, `${nombre} está en atención`)}>Empezar atención</button>}
        {!pago && cita.estado === "en_progreso" && <button type="button" className="btn btn-sec" disabled={ocupado} onClick={() => cambiar({ estado: "completada" }, `Atención terminada: ${nombre}. Falta cobrar`)}>Terminar atención</button>}
      </div>}
      {equipo && !pago && cita.estado !== "completada" && <div className="mt-auto flex flex-wrap gap-2.5 border-t border-borde pt-4">
        {cita.estado !== "cancelada" && <button type="button" className="btn btn-dansec" onClick={() => setVista("cancelar")}>Cancelar cita</button>}
        {cita.estado !== "en_progreso" && <button type="button" className="btn btn-link text-vino" onClick={() => setVista("eliminar")}>Eliminar porque fue un error</button>}
      </div>}
    </Panel>
    {vista === "cancelar" && <Dialogo titulo={`¿Cancelar la cita de ${corto}?`} volver="Mantener cita" confirmar="Cancelar cita" ocupado={ocupado} onClose={() => { setError(""); setVista("ver"); }} onConfirm={() => cambiar({ estado: "cancelada" }, `Cita cancelada: ${nombre}`)}>
      <p>{serviciosDe(cita)}, {formatDayLabel(cita.fecha).toLowerCase()} a las {formatTime(cita.hora_inicio)}. La hora quedará libre y la cita seguirá en su historial como cancelada.</p>{falloEn}
    </Dialogo>}
    {vista === "eliminar" && <Dialogo titulo="¿Eliminar esta cita?" volver="No eliminar" confirmar="Eliminar cita" ocupado={ocupado} onClose={() => { setError(""); setVista("ver"); }} onConfirm={eliminar}>
      <p>Se borrará la cita de {nombre} y no se podrá recuperar.{cita.estado !== "cancelada" && " Si no va a venir, es mejor cancelarla para conservar el historial."}</p>{falloEn}
    </Dialogo>}
  </>;
}

function Asignar({ cita, opciones, colorFor, ocupado, error, onClose, onGuardar }: { cita: Appointment; opciones: Opciones; colorFor: WorkerColorFn; ocupado: boolean; error: string; onClose: () => void; onGuardar: (id: string, nombre: string) => void }) {
  const [id, setId] = useState("");
  const { datos } = useDatos<{ data: Appointment[] }>(`/api/citas?desde=${cita.fecha}&hasta=${cita.fecha}`);
  const inicio = minutos(cita.hora_inicio);
  const elegida = opciones.empleados.find((e) => e.id === id);
  return (
    <Panel titulo={`¿Quién atiende a ${primerNombre(clienteDe(cita))}?`} sub={`${serviciosDe(cita)}, ${formatDayLabel(cita.fecha).toLowerCase()}, ${horarioDe(cita)}`} onClose={onClose} ocupado={ocupado} pie={<button type="button" className="btn btn-pri btn-alto w-full" disabled={!elegida || ocupado} onClick={() => elegida && onGuardar(id, elegida.nombre)}>{ocupado ? "Guardando…" : elegida ? `Asignar a ${elegida.nombre}` : "Elige a una persona"}</button>}>
      {error && <Aviso tipo="mal" titulo="No se asignó">{error}</Aviso>}
      <QuienAtiende opciones={opciones} citas={datos?.data || []} inicio={inicio} duracion={finDe(cita) - inicio} value={id} onChange={setId} colorFor={colorFor} excepto={cita.id} sinAsignar={false} />
    </Panel>
  );
}

/** Lo que esta misma persona del equipo le hizo antes al cliente. */
function Anteriores({ cita }: { cita: Appointment }) {
  const { datos } = useDatos<{ data: Appointment[] }>(`/api/citas?cliente=${cita.id_cliente}&hasta=${cita.fecha}`);
  const antes = (datos?.data || []).filter((c) => c.id !== cita.id && c.estado === "completada").reverse().slice(0, 6);
  if (!antes.length) return null;
  return <section><h3 className="mb-1 font-semibold">Lo que le hiciste antes</h3><ul className="lista">{antes.map((c) => <li key={c.id} className="flex justify-between gap-3 py-3"><span>{serviciosDe(c)}</span><span className="chico flex-none"><CalendarDays aria-hidden="true" size={14} className="mr-1 inline" />{formatShortDay(c.fecha)}</span></li>)}</ul></section>;
}
