"use client";

import { Search, X } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { Campo } from "@/components/ui/piezas";
import { cn, normalizar } from "@/lib/utils";
import { nombreCompleto } from "./cita-utils";
import type { Cliente } from "./types";

export interface ClientSelection { cliente: Cliente | null; invitado: boolean; nombre: string; telefono: string }
export const SIN_CLIENTE: ClientSelection = { cliente: null, invitado: false, nombre: "", telefono: "" };

/** Busca un cliente registrado o anota a alguien solo para esta cita. */
export default function ClientPicker({ clientes, value, onChange, onRegistrar }: {
  clientes: Cliente[]; value: ClientSelection; onChange: (value: ClientSelection) => void; onRegistrar: (nombre: string) => void;
}) {
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const id = useId();
  const encontrados = useMemo(() => {
    const buscado = normalizar(texto), digitos = texto.replace(/\D/g, "");
    if (!buscado) return clientes.slice(0, 8);
    return clientes.filter((c) => normalizar(nombreCompleto(c)).includes(buscado) || (digitos.length > 2 && (c.telefono || "").replace(/\D/g, "").includes(digitos))).slice(0, 8);
  }, [clientes, texto]);

  if (value.cliente) return (
    <div>
      <p className="etiqueta">Cliente *</p>
      <div className="flex min-h-14 items-center gap-3 rounded-xl border border-oliva bg-oliva-suave py-1.5 pl-3.5 pr-1.5">
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">{nombreCompleto(value.cliente)}</p>{value.cliente.telefono && <p className="chico">{value.cliente.telefono}</p>}</div>
        <button type="button" className="btn btn-link" onClick={() => onChange(SIN_CLIENTE)}>Cambiar</button>
      </div>
    </div>
  );

  if (value.invitado) return (
    <div className="flex flex-col gap-4">
      <Campo etiqueta="Nombre *" ayuda="Solo para esta cita. Podrás registrar a la persona después."><input required maxLength={120} value={value.nombre} onChange={(e) => onChange({ ...value, nombre: e.target.value })} /></Campo>
      <Campo etiqueta="Teléfono"><input type="tel" maxLength={40} value={value.telefono} onChange={(e) => onChange({ ...value, telefono: e.target.value })} /></Campo>
      <button type="button" className="btn btn-link self-start" onClick={() => onChange(SIN_CLIENTE)}>Buscar en los clientes registrados</button>
    </div>
  );

  const elegir = (cliente: Cliente) => { onChange({ ...SIN_CLIENTE, cliente }); setAbierto(false); };
  const teclas = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); setAbierto(true);
      setActivo((i) => Math.max(0, Math.min(encontrados.length - 1, i + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (abierto && encontrados[activo]) elegir(encontrados[activo]);
    } else if (event.key === "Escape" && abierto) { event.preventDefault(); event.stopPropagation(); setAbierto(false); }
  };

  return (
    <div>
      <label htmlFor={id} className="etiqueta">Cliente *</label>
      <div className="relative">
        <Search aria-hidden="true" size={18} strokeWidth={1.6} className="pointer-events-none absolute left-3.5 top-[15px] text-tinta-suave" />
        <input
          id={id} type="text" role="combobox" autoComplete="off" aria-expanded={abierto} aria-controls={`${id}-l`} aria-autocomplete="list"
          aria-activedescendant={abierto && encontrados[activo] ? `${id}-${activo}` : undefined}
          className="campo pl-11" placeholder="Busca por nombre o teléfono" value={texto}
          onChange={(e) => { setTexto(e.target.value); setActivo(0); setAbierto(true); }}
          onFocus={() => setAbierto(true)} onBlur={() => setAbierto(false)} onKeyDown={teclas}
        />
        {abierto && (
          <ul id={`${id}-l`} role="listbox" aria-label="Clientes" className="absolute inset-x-0 top-[calc(100%+4px)] z-10 m-0 max-h-72 list-none overflow-y-auto rounded-xl border border-borde-boton bg-hoja p-1.5">
            {encontrados.map((cliente, i) => (
              // mousedown: se elige antes de que el campo pierda el foco
              <li key={cliente.id} id={`${id}-${i}`} role="option" aria-selected={i === activo} onMouseDown={(e) => { e.preventDefault(); elegir(cliente); }} className={cn("flex min-h-12 cursor-pointer flex-col justify-center rounded-lg px-3 py-1.5", i === activo ? "bg-oliva-suave" : "hover:bg-papel")}>
                <span className="font-medium">{nombreCompleto(cliente)}</span>{cliente.telefono && <span className="chico">{cliente.telefono}</span>}
              </li>
            ))}
            {encontrados.length === 0 && <li className="texto px-3 py-3">Nadie registrado con ese dato. Usa las opciones de abajo.</li>}
          </ul>
        )}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-4">
        <button type="button" className="btn btn-link" onClick={() => onRegistrar(texto.trim())}>Registrar cliente nuevo</button>
        <button type="button" className="btn btn-link" onClick={() => onChange({ ...SIN_CLIENTE, invitado: true, nombre: texto.trim() })}>Solo por esta vez, sin registrar</button>
      </div>
      {texto && !abierto && <p className="chico flex items-center gap-1"><X aria-hidden="true" size={14} />Aún no eliges a nadie de la lista</p>}
    </div>
  );
}
