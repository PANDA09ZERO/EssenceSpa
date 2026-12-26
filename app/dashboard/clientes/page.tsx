"use client";

import { ChevronRight, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { activa, minutos, nombreCompleto, plural } from "@/components/calendar/cita-utils";
import ClienteForm from "@/components/calendar/ClienteForm";
import type { Appointment, Cliente } from "@/components/calendar/types";
import { Campo, Cargando, Encabezado, Mensaje, NoCargo } from "@/components/ui/piezas";
import { formatShortDay } from "@/lib/lima-time";
import { useAhora, useDatos } from "@/lib/usar-datos";
import { formatTime, normalizar } from "@/lib/utils";

export default function ClientesPage() {
  const router = useRouter();
  const { hoy, minuto } = useAhora();
  const clientes = useDatos<{ data: Cliente[] }>("/api/clientes");
  const proximas = useDatos<{ data: Appointment[] }>(`/api/citas?desde=${hoy}`);
  const [texto, setTexto] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const todos = clientes.datos?.data || [];
  const buscado = normalizar(texto), digitos = texto.replace(/\D/g, "");
  const lista = todos.filter((c) => !buscado || normalizar(nombreCompleto(c)).includes(buscado) || (digitos.length > 2 && (c.telefono || "").replace(/\D/g, "").includes(digitos)));

  // Las citas llegan ordenadas: la primera de cada cliente es la más cercana.
  const siguiente = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const c of proximas.datos?.data || []) {
      if (!c.id_cliente || !activa(c) || c.estado === "completada" || mapa.has(c.id_cliente) || (c.fecha === hoy && minutos(c.hora_inicio) < minuto && c.estado !== "en_progreso")) continue;
      mapa.set(c.id_cliente, c.estado === "en_progreso" ? "Hoy, en atención" : `${c.fecha === hoy ? "Hoy" : formatShortDay(c.fecha)}, ${formatTime(c.hora_inicio)}`);
    }
    return mapa;
  }, [proximas.datos, hoy, minuto]);

  return <>
    <Encabezado titulo="Clientes" sub={clientes.datos ? plural(todos.length, "persona registrada", "personas registradas") : undefined}>
      <button type="button" className="btn btn-pri" onClick={() => setNuevo(true)}><UserPlus size={18} strokeWidth={1.6} />Registrar cliente</button>
    </Encabezado>
    {todos.length > 0 && <Campo etiqueta="Buscar cliente" className="w-full max-w-[480px]"><input type="search" placeholder="Escribe un nombre o un teléfono" value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>}
    {clientes.cargando ? <Cargando /> : clientes.error && !clientes.datos ? <NoCargo titulo="No se pudo cargar la lista de clientes" onRetry={clientes.recargar}>{clientes.error}</NoCargo>
      : todos.length === 0 ? <div className="tarjeta"><Mensaje titulo="Aún no hay clientes registrados" accion={<button type="button" className="btn btn-pri" onClick={() => setNuevo(true)}>Registrar el primero</button>}>Al registrar a alguien podrás ver sus visitas y sus próximas citas.</Mensaje></div>
      : lista.length === 0 ? <div className="tarjeta"><Mensaje titulo="Nadie con ese dato" accion={<button type="button" className="btn btn-sec" onClick={() => setTexto("")}>Ver todos</button>}>Revisa cómo está escrito o registra a la persona.</Mensaje></div>
      : <>
        <div className="tarjeta hidden overflow-x-auto md:block"><table className="tabla">
          <thead><tr><th scope="col">Nombre</th><th scope="col">Teléfono</th><th scope="col">Próxima cita</th></tr></thead>
          <tbody>{lista.map((c) => <tr key={c.id}><th scope="row" className="font-semibold"><Link href={`/dashboard/clientes/${c.id}`} className="flex min-h-[60px] items-center underline-offset-4 hover:underline">{nombreCompleto(c)}</Link></th><td className="tabular-nums">{c.telefono || "Sin teléfono"}</td><td>{siguiente.get(c.id) || "Sin cita"}</td></tr>)}</tbody>
        </table></div>
        <ul className="lista md:hidden">{lista.map((c) => <li key={c.id}><Link href={`/dashboard/clientes/${c.id}`} className="flex items-center gap-3 py-3.5 no-underline"><span className="min-w-0 flex-1"><span className="block text-base font-semibold [overflow-wrap:anywhere]">{nombreCompleto(c)}</span><span className="chico block">{c.telefono || "Sin teléfono"}</span>{siguiente.has(c.id) && <span className="chico block">Próxima cita: {siguiente.get(c.id)!.replace("Hoy", "hoy")}</span>}</span><ChevronRight aria-hidden="true" size={18} strokeWidth={1.6} /></Link></li>)}</ul>
      </>}
    {nuevo && <ClienteForm registrados={todos} onAbrir={(c) => router.push(`/dashboard/clientes/${c.id}`)} onClose={() => setNuevo(false)} onSaved={(c) => router.push(`/dashboard/clientes/${c.id}`)} />}
  </>;
}
