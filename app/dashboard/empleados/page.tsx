"use client";

import { UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { nombreCompleto, plural } from "@/components/calendar/cita-utils";
import { buildWorkerColors } from "@/components/calendar/worker-colors";
import { useSupabase } from "@/components/layout/SupabaseProvider";
import { avisar, Aviso, Campo, Cargando, Encabezado, NoCargo, Una } from "@/components/ui/piezas";
import { Dialogo, Panel } from "@/components/ui/ventanas";
import { NOMBRE_ROL } from "@/lib/roles";
import { pedir, useDatos, useGuardar } from "@/lib/usar-datos";

interface Empleado { id: string; nombre: string; apellido: string; email: string | null; telefono: string | null; cargo: string | null; rol: string | null; especialidad: string[] | null; created_at?: string | null }

const ROLES = [["manicurista", "Ve y atiende solo sus citas"], ["recepcionista", "Agenda, clientes, caja y reportes"], ["admin", "Todo, incluidos precios y equipo"]];

export default function EquipoPage() {
  const { user } = useSupabase();
  const { datos, error, cargando, recargar } = useDatos<{ data: Empleado[] }>("/api/empleados");
  const [abierto, setAbierto] = useState<{ persona: Empleado | null } | null>(null);
  const lista = useMemo(() => datos?.data || [], [datos]);
  const colorFor = useMemo(() => buildWorkerColors([], lista), [lista]);
  const equipo = lista.filter((p) => p.rol); // sin rol: ya no está, pero conserva su color en la agenda
  return <>
    <Encabezado titulo="Equipo" sub={datos && `${plural(equipo.length, "persona", "personas")}. El color de la uña es el que verás en la agenda`}><button type="button" className="btn btn-pri" onClick={() => setAbierto({ persona: null })}><UserPlus size={18} strokeWidth={1.6} />Agregar persona</button></Encabezado>
    {cargando ? <Cargando /> : error && !datos ? <NoCargo titulo="No se pudo cargar el equipo" onRetry={recargar}>{error}</NoCargo> : (
      <ul className="lista">{equipo.map((p) => <li key={p.id} className="flex items-center gap-4 py-4 md:gap-5">
        <Una nombre={nombreCompleto(p)} color={colorFor(p.id)} ancho={44} />
        <div className="min-w-0 flex-1"><p className="text-[17px] font-semibold [overflow-wrap:anywhere]">{nombreCompleto(p)}</p><p className="texto">{[p.cargo, p.especialidad?.join(", ")].filter(Boolean).join(": ") || "Sin cargo"}</p><p className="chico md:hidden">Acceso: {NOMBRE_ROL[p.rol!] || p.rol}</p></div>
        <div className="flex-1 max-md:hidden"><p className="chico">Acceso</p><p>{NOMBRE_ROL[p.rol!] || p.rol}</p></div>
        <button type="button" className="btn btn-sec" aria-label={`Editar a ${nombreCompleto(p)}`} onClick={() => setAbierto({ persona: p })}>Editar</button>
      </li>)}</ul>
    )}
    {abierto && <PersonaForm persona={abierto.persona} propia={abierto.persona?.id === user?.empleadoId} onClose={() => setAbierto(null)} onSaved={() => { setAbierto(null); void recargar(); }} />}
  </>;
}

function PersonaForm({ persona, propia, onClose, onSaved }: { persona: Empleado | null; propia: boolean; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ nombre: persona?.nombre || "", apellido: persona?.apellido || "", email: persona?.email || "", telefono: persona?.telefono || "", cargo: persona?.cargo || "", especialidad: (persona?.especialidad || []).join(", "), rol: persona?.rol || "manicurista", password: "" });
  const [quitar, setQuitar] = useState(false);
  const { ocupado, error, setError, guardar } = useGuardar();
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const enviar = () => guardar(async () => {
    const { password, ...datos } = f;
    await pedir(persona ? `/api/empleados/${persona.id}` : "/api/empleados", persona ? "PATCH" : "POST", password ? f : datos);
    avisar(persona ? `Cambios guardados: ${f.nombre}` : `${f.nombre} ya puede ingresar con su correo`); onSaved();
  });
  return <>
    <Panel titulo={persona ? `Editar a ${persona.nombre}` : "Agregar persona"} onClose={onClose} onSubmit={enviar} ocupado={ocupado} pie={<>
      <button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado}>{ocupado ? "Guardando…" : persona ? "Guardar cambios" : "Agregar al equipo"}</button>
      {persona && !propia && <button type="button" className="btn btn-link text-vino" disabled={ocupado} onClick={() => { setError(""); setQuitar(true); }}>Quitar del equipo</button>}
    </>}>
      {error && !quitar && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>}
      <div className="flex flex-wrap gap-3">
        <Campo etiqueta="Nombre *" className="flex-[1_1_150px]"><input required maxLength={120} {...campo("nombre")} /></Campo>
        <Campo etiqueta="Apellido *" className="flex-[1_1_150px]"><input required maxLength={120} {...campo("apellido")} /></Campo>
      </div>
      <Campo etiqueta="Correo para ingresar *"><input type="email" required autoComplete="off" {...campo("email")} /></Campo>
      <Campo etiqueta="Teléfono"><input type="tel" maxLength={40} {...campo("telefono")} /></Campo>
      <Campo etiqueta="Cargo"><input maxLength={120} placeholder="Por ejemplo, manicurista" {...campo("cargo")} /></Campo>
      <Campo etiqueta="Especialidades" ayuda="Sepáralas con comas"><input {...campo("especialidad")} /></Campo>
      <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="etiqueta">Qué puede hacer *</legend>
        {ROLES.map(([rol, detalle]) => <label key={rol} className="opcion"><input type="radio" name="rol" value={rol} checked={f.rol === rol} disabled={propia} onChange={() => setF({ ...f, rol })} /><span><span className="block font-semibold">{NOMBRE_ROL[rol]}</span><span className="chico">{detalle}</span></span></label>)}
        {propia && <p className="chico">No puedes cambiar tu propio acceso. Pídelo a otra persona de administración.</p>}
      </fieldset>
      <Campo etiqueta={persona ? "Contraseña nueva" : "Contraseña *"} ayuda={persona ? "Mínimo 8 caracteres. Déjala vacía para no cambiarla" : "Mínimo 8 caracteres"}><input type="password" autoComplete="new-password" minLength={8} required={!persona} {...campo("password")} /></Campo>
    </Panel>
    {quitar && persona && <Dialogo titulo={`¿Quitar a ${persona.nombre} del equipo?`} volver="Mantener en el equipo" confirmar="Quitar del equipo" ocupado={ocupado} onClose={() => { setError(""); setQuitar(false); }} onConfirm={() => guardar(async () => { const { sinAsignar } = await pedir<{ sinAsignar: number }>(`/api/empleados/${persona.id}`, "DELETE"); avisar(`${persona.nombre} ya no puede ingresar${sinAsignar ? `. ${plural(sinAsignar, "cita quedó", "citas quedaron")} sin asignar` : ""}`); onSaved(); })}><p>Ya no podrá ingresar. Sus citas por atender quedarán sin asignar para que otra persona las tome. Las anteriores conservan su nombre.</p>{error && <Aviso tipo="mal" titulo="No se quitó">{error}</Aviso>}</Dialogo>}
  </>;
}
