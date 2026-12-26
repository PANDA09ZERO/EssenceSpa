"use client";

import { useState } from "react";
import { Aviso, Campo } from "@/components/ui/piezas";
import { Panel } from "@/components/ui/ventanas";
import { pedir, useGuardar } from "@/lib/usar-datos";
import { nombreCompleto } from "./cita-utils";
import type { Cliente } from "./types";

export type ClienteCompleto = Cliente & { fecha_nacimiento?: string | null };

/** Registra o edita un cliente. Con `citaId`, registra a la persona de esa cita y la deja en su ficha. */
export default function ClienteForm({ cliente, inicial, citaId, registrados = [], onAbrir, onClose, onSaved, onEliminar }: {
  cliente?: ClienteCompleto; inicial?: { nombre?: string; telefono?: string | null }; citaId?: string; registrados?: Cliente[];
  onAbrir?: (cliente: Cliente) => void; onClose: () => void; onSaved: (cliente: ClienteCompleto) => void; onEliminar?: () => void;
}) {
  const [primero = "", ...resto] = (inicial?.nombre || "").trim().split(/\s+/);
  const [datos, setDatos] = useState({
    nombre: cliente?.nombre || primero, apellido: cliente?.apellido || resto.join(" "), telefono: cliente?.telefono || inicial?.telefono || "",
    email: cliente?.email || "", fecha_nacimiento: cliente?.fecha_nacimiento || "",
  });
  const { ocupado, error, guardar } = useGuardar();
  const cambiar = (campo: keyof typeof datos) => ({ value: datos[campo], onChange: (e: { target: { value: string } }) => setDatos({ ...datos, [campo]: e.target.value }) });

  const digitos = (t?: string | null) => (t || "").replace(/\D/g, "").slice(-9);
  const repetido = digitos(datos.telefono).length === 9 ? registrados.find((c) => c.id !== cliente?.id && digitos(c.telefono) === digitos(datos.telefono)) : undefined;

  const enviar = () => guardar(async () => {
    const url = citaId ? `/api/citas/${citaId}/convertir` : cliente ? `/api/clientes/${cliente.id}` : "/api/clientes";
    const { data } = await pedir<{ data: ClienteCompleto }>(url, cliente ? "PATCH" : "POST", datos);
    onSaved(data);
  });

  return (
    <Panel titulo={cliente ? "Editar datos" : citaId ? "Registrar como cliente" : "Registrar cliente"} sub={cliente ? nombreCompleto(cliente) : citaId ? "La cita quedará en su ficha" : undefined} onClose={onClose} onSubmit={enviar} ocupado={ocupado} pie={<>
      <button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado}>{ocupado ? "Guardando…" : cliente ? "Guardar cambios" : "Registrar cliente"}</button>
      {onEliminar && <button type="button" className="btn btn-link text-vino" disabled={ocupado} onClick={onEliminar}>Eliminar cliente</button>}
    </>}>
      {error && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>}
      <Campo etiqueta="Nombre *"><input required maxLength={120} {...cambiar("nombre")} /></Campo>
      <Campo etiqueta="Apellido"><input maxLength={120} {...cambiar("apellido")} /></Campo>
      <Campo etiqueta="Teléfono"><input type="tel" maxLength={40} {...cambiar("telefono")} /></Campo>
      {repetido && <Aviso tipo="ojo" titulo={`${nombreCompleto(repetido)} ya tiene este teléfono`}>{onAbrir ? <button type="button" className="btn btn-link min-h-11" onClick={() => onAbrir(repetido)}>Usar la ficha de {repetido.nombre}</button> : "Revisa que no estés registrando dos veces a la misma persona."}</Aviso>}
      <Campo etiqueta="Correo"><input type="email" maxLength={160} {...cambiar("email")} /></Campo>
      {!citaId && <Campo etiqueta="Cumpleaños"><input type="date" {...cambiar("fecha_nacimiento")} /></Campo>}
    </Panel>
  );
}
