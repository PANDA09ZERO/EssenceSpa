"use client";

import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { avisar, Aviso, Campo } from "@/components/ui/piezas";
import { Panel } from "@/components/ui/ventanas";
import { formatDayLabel, limaTodayKey } from "@/lib/lima-time";
import { pedir, useAhora, useDatos, useGuardar } from "@/lib/usar-datos";
import { formatServiceName, formatTime, soles } from "@/lib/utils";
import { aHora, clienteDe, cruce, horarioDe, minutos, nombreCompleto, primerNombre, rango, serviciosDe } from "./cita-utils";
import ClienteForm from "./ClienteForm";
import ClientPicker, { SIN_CLIENTE, type ClientSelection } from "./ClientPicker";
import QuienAtiende from "./QuienAtiende";
import type { Appointment, Cliente, Opciones } from "./types";
import type { WorkerColorFn } from "./worker-colors";

export interface CitaInicial { fecha?: string; hora?: string; empleado?: string; cliente?: Cliente }

const JORNADA = { desde: 9 * 60, hasta: 19 * 60 }; // solo para sugerir horas; se puede escribir cualquier otra

/** Crea una cita o cambia una existente (`cita`). */
export default function AppointmentForm({ cita, inicial = {}, opciones, colorFor, onClose, onSaved }: {
  cita?: Appointment; inicial?: CitaInicial; opciones: Opciones; colorFor: WorkerColorFn; onClose: () => void; onSaved: () => void;
}) {
  const originales = useMemo(() => cita ? (cita.cita_detalles?.length ? cita.cita_detalles.map((d) => d.id_servicio) : [cita.id_servicio].filter((x): x is string => Boolean(x))) : [], [cita]);
  const [quien, setQuien] = useState<ClientSelection>(() => cita
    ? cita.id_cliente
      ? { ...SIN_CLIENTE, cliente: { id: cita.id_cliente, nombre: clienteDe(cita), telefono: cita.clientes?.telefono } }
      : { cliente: null, invitado: true, nombre: cita.nombre_invitado || "", telefono: cita.telefono_invitado || "" }
    : { ...SIN_CLIENTE, cliente: inicial.cliente || null });
  const [servicios, setServicios] = useState<string[]>(originales);
  const [fecha, setFecha] = useState(cita?.fecha || inicial.fecha || limaTodayKey());
  const [hora, setHora] = useState((cita?.hora_inicio || inicial.hora || "").padStart(cita || inicial.hora ? 5 : 0, "0"));
  const [empleado, setEmpleado] = useState(cita?.id_empleado || opciones.empleados.find((e) => e.rol && e.id === inicial.empleado)?.id || "");
  const [notas, setNotas] = useState(cita?.notas || "");
  const [registrar, setRegistrar] = useState<string | null>(null);
  const [nuevos, setNuevos] = useState<Cliente[]>([]);
  const { ocupado, error, setError, guardar } = useGuardar();
  const { hoy, minuto } = useAhora();
  const { datos } = useDatos<{ data: Appointment[] }>(fecha ? `/api/citas?desde=${fecha}&hasta=${fecha}` : null);
  const delDia = datos?.data || [];

  // El precio acordado de la cita se mantiene; los servicios que se agregan usan el de hoy.
  const catalogo = (id: string) => {
    const actual = cita?.cita_detalles?.find((d) => d.id_servicio === id);
    const vigente = opciones.servicios.find((s) => s.id === id);
    return { nombre: formatServiceName(actual?.servicios?.nombre || vigente?.nombre || cita?.servicios?.nombre), precio: Number(actual?.subtotal ?? vigente?.precio ?? 0), duracion: Number(actual?.servicios?.duracion ?? vigente?.duracion ?? 0) };
  };
  const elegidos = servicios.map((id) => ({ id, ...catalogo(id) }));
  const cambiaronServicios = servicios.length !== originales.length || servicios.some((id) => !originales.includes(id));
  const duracion = elegidos.reduce((t, s) => t + s.duracion, 0);
  const total = cita && !cambiaronServicios ? Number(cita.total) : elegidos.reduce((t, s) => t + s.precio, 0);
  const inicio = hora ? minutos(hora) : null;
  const seMovio = Boolean(cita && (fecha !== cita.fecha || (inicio !== null && inicio !== minutos(cita.hora_inicio))));
  const choque = empleado && inicio !== null ? cruce(delDia, empleado, inicio, inicio + (duracion || 60), cita?.id) : undefined;
  const persona = opciones.empleados.find((e) => e.id === empleado);
  const yaPaso = fecha < hoy || (fecha === hoy && inicio !== null && inicio < minuto);

  const horasLibres = Array.from({ length: (JORNADA.hasta - JORNADA.desde) / 30 }, (_, i) => JORNADA.desde + i * 30)
    .filter((m) => (fecha !== hoy || m >= minuto) && m + (duracion || 30) <= JORNADA.hasta + 60 && (!empleado || !cruce(delDia, empleado, m, m + (duracion || 60), cita?.id)));

  const enviar = () => {
    if (!quien.cliente && !quien.nombre.trim()) return setError("Elige un cliente de la lista o escribe el nombre de la persona.");
    if (!servicios.length) return setError("Agrega al menos un servicio.");
    void guardar(async () => {
      const cuerpo = {
        id_cliente: quien.cliente?.id || null, nombre_invitado: quien.cliente ? null : quien.nombre.trim(), telefono_invitado: quien.cliente ? null : quien.telefono.trim() || null,
        id_empleado: empleado || null, notas,
      };
      // Al cambiar una cita solo se manda lo que cambió, para conservar su precio y su hora de fin.
      if (cita) await pedir(`/api/citas/${cita.id}`, "PATCH", { ...cuerpo, ...(cambiaronServicios ? { servicios } : {}), ...(seMovio ? { fecha, hora_inicio: hora } : {}) });
      else await pedir("/api/citas", "POST", { ...cuerpo, servicios, fecha, hora_inicio: hora });
      const nombre = quien.cliente ? nombreCompleto(quien.cliente) : quien.nombre.trim();
      avisar(cita ? `Cambios guardados: ${nombre}` : `Cita guardada: ${nombre}${persona ? ` con ${persona.nombre}` : ""}, ${formatTime(hora)}`);
      onSaved();
    });
  };

  return <>
    <Panel titulo={cita ? "Cambiar cita" : "Nueva cita"} sub={cita ? `${clienteDe(cita)}, ${serviciosDe(cita).toLocaleLowerCase("es")}` : "Los campos marcados con * son obligatorios"} onClose={onClose} onSubmit={enviar} ocupado={ocupado} pie={<>
      <div aria-live="polite" className="flex items-baseline justify-between gap-3 text-base tabular-nums"><span className="text-tinta-suave">{inicio !== null && duracion ? rango(inicio, inicio + duracion) : "Total"}</span><strong className="text-xl font-semibold">{soles(total)}</strong></div>
      <button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado}>{ocupado ? "Guardando…" : cita ? "Guardar cambios" : "Guardar cita"}</button>
    </>}>
      {error && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>}
      {seMovio && inicio !== null && <Aviso titulo={`Pasará al ${formatDayLabel(fecha).toLowerCase()}, ${formatTime(hora)}`}>Su hora anterior, {formatDayLabel(cita!.fecha).toLowerCase()} a las {formatTime(cita!.hora_inicio)}, quedará libre. Avísale a {primerNombre(clienteDe(cita!))}.</Aviso>}
      <ClientPicker clientes={[...nuevos, ...opciones.clientes]} value={quien} onChange={setQuien} onRegistrar={setRegistrar} />
      <div>
        <Campo etiqueta="Servicios *">
          <select value="" onChange={(e) => { if (e.target.value) setServicios([...servicios, e.target.value]); }}>
            <option value="">{servicios.length ? "Agregar otro servicio" : "Elegir servicio"}</option>
            {opciones.servicios.filter((s) => !servicios.includes(s.id)).map((s) => <option key={s.id} value={s.id}>{formatServiceName(s.nombre)}, {soles(s.precio)}</option>)}
          </select>
        </Campo>
        <ul className="m-0 list-none p-0">
          {elegidos.map((s) => <li key={s.id} className="flex items-center gap-2 border-b border-borde py-1.5"><div className="min-w-0 flex-1"><p className="font-semibold">{s.nombre}</p><p className="chico tabular-nums">{s.duracion ? `${s.duracion} min, ` : ""}{soles(s.precio)}</p></div><button type="button" className="btn-icono" aria-label={`Quitar ${s.nombre}`} onClick={() => setServicios(servicios.filter((id) => id !== s.id))}><X size={18} strokeWidth={1.6} /></button></li>)}
        </ul>
      </div>
      <div className="flex flex-wrap gap-3">
        <Campo etiqueta="Día *" className="flex-[1_1_160px]"><input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} /></Campo>
        <Campo etiqueta="Hora *" className="flex-[1_1_130px]"><input type="time" required value={hora} onChange={(e) => setHora(e.target.value)} /></Campo>
      </div>
      {horasLibres.length > 0 && <div role="group" aria-label="Horas libres">
        <p className="chico mb-2">{persona ? `Horas libres de ${persona.nombre}` : "Horas sugeridas"}</p>
        <div className="grid grid-cols-3 gap-2 md:grid-cols-4">{horasLibres.map((m) => <button key={m} type="button" aria-pressed={inicio === m} onClick={() => setHora(aHora(m))} className="elegible min-h-11 px-1 !text-sm tabular-nums">{formatTime(aHora(m))}</button>)}</div>
      </div>}
      {choque && <Aviso tipo="ojo" titulo={`${persona?.nombre} tiene otra cita de ${horarioDe(choque)}`}>Elige otra hora u otra persona.</Aviso>}
      {!cita && yaPaso && <Aviso tipo="ojo" titulo="Esa hora ya pasó">Puedes guardarla igual, por ejemplo para anotar algo que ya se atendió.</Aviso>}
      <QuienAtiende opciones={opciones} citas={delDia} inicio={inicio} duracion={duracion || 60} value={empleado} onChange={setEmpleado} colorFor={colorFor} excepto={cita?.id} />
      <Campo etiqueta="Nota para el equipo"><textarea maxLength={1000} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Por ejemplo, viene con su bebé" /></Campo>
    </Panel>
    {registrar !== null && <ClienteForm inicial={{ nombre: registrar }} registrados={opciones.clientes} onAbrir={(c) => { setQuien({ ...SIN_CLIENTE, cliente: c }); setRegistrar(null); }} onClose={() => setRegistrar(null)} onSaved={(c) => { setNuevos([c, ...nuevos]); setQuien({ ...SIN_CLIENTE, cliente: c }); setRegistrar(null); }} />}
  </>;
}
