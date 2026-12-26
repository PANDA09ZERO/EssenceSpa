"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { avisar, Aviso, Campo, Cargando, Encabezado, Interruptor, Mensaje, NoCargo } from "@/components/ui/piezas";
import { Panel } from "@/components/ui/ventanas";
import { formatShortDay, limaTodayKey } from "@/lib/lima-time";
import { pedir, useDatos, useGuardar } from "@/lib/usar-datos";
import { cn } from "@/lib/utils";

interface Promocion { id: string; nombre: string; descripcion: string | null; descuento: number; fecha_inicio: string | null; fecha_fin: string | null; activa: boolean }

function vigencia(p: Promocion) {
  const hoy = limaTodayKey();
  if (p.fecha_fin && p.fecha_fin < hoy) return "Terminada";
  if (!p.activa) return "Pausada";
  return p.fecha_inicio && p.fecha_inicio > hoy ? "Programada" : "Vigente";
}
const fechas = (p: Promocion) => p.fecha_inicio && p.fecha_fin ? `Del ${formatShortDay(p.fecha_inicio)} al ${formatShortDay(p.fecha_fin)}` : p.fecha_fin ? `Hasta el ${formatShortDay(p.fecha_fin)}` : p.fecha_inicio ? `Desde el ${formatShortDay(p.fecha_inicio)}` : "Sin fecha de fin";

export default function PromocionesPage() {
  const { datos, error, cargando, recargar } = useDatos<{ data: Promocion[] }>("/api/promociones");
  const [abierta, setAbierta] = useState<{ promo: Promocion | null } | null>(null);
  const lista = datos?.data || [];
  return <>
    <Encabezado titulo="Promociones" sub="Las vigentes aparecen en la página pública"><button type="button" className="btn btn-pri" onClick={() => setAbierta({ promo: null })}><Plus size={18} strokeWidth={1.6} />Crear promoción</button></Encabezado>
    {cargando ? <Cargando filas={3} /> : error && !datos ? <NoCargo titulo="No se pudieron cargar las promociones" onRetry={recargar}>{error}</NoCargo>
      : lista.length === 0 ? <div className="tarjeta"><Mensaje titulo="Aún no hay promociones" accion={<button type="button" className="btn btn-pri" onClick={() => setAbierta({ promo: null })}>Crear la primera</button>}>Las vigentes se muestran en la página pública y se pueden aplicar al cobrar.</Mensaje></div>
      : <ul className="m-0 flex list-none flex-col gap-4 p-0">{lista.map((p) => {
        const estado = vigencia(p);
        return <li key={p.id} className="tarjeta flex flex-col overflow-hidden md:flex-row md:items-stretch">
          <div className={cn("flex items-center px-6 py-5 font-titulo text-[52px] leading-none md:w-[200px]", estado === "Vigente" ? "bg-vino text-white" : "bg-gris")}>{Number(p.descuento)}&nbsp;%</div>
          <div className="flex min-w-0 flex-1 flex-col gap-1 px-6 py-5"><h2 className="font-texto text-lg font-semibold [overflow-wrap:anywhere]">{p.nombre}</h2>{p.descripcion && <p className="texto">{p.descripcion}</p>}<p className="texto">{fechas(p)}</p></div>
          <div className="flex items-center justify-between gap-4 px-6 pb-5 md:py-5"><span className="font-semibold">{estado}</span><button type="button" className="btn btn-sec" aria-label={`${estado === "Terminada" ? "Usar de nuevo" : "Editar"} ${p.nombre}`} onClick={() => setAbierta({ promo: p })}>{estado === "Terminada" ? "Usar de nuevo" : "Editar"}</button></div>
        </li>;
      })}</ul>}
    {abierta && <PromocionForm promo={abierta.promo} onClose={() => setAbierta(null)} onSaved={() => { setAbierta(null); void recargar(); }} />}
  </>;
}

function PromocionForm({ promo, onClose, onSaved }: { promo: Promocion | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ nombre: promo?.nombre || "", descuento: promo ? String(promo.descuento) : "", descripcion: promo?.descripcion || "", fecha_inicio: promo?.fecha_inicio || "", fecha_fin: promo?.fecha_fin || "" });
  const [activa, setActiva] = useState(promo?.activa ?? true);
  const { ocupado, error, guardar } = useGuardar();
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const enviar = () => guardar(async () => {
    await pedir(promo ? `/api/promociones/${promo.id}` : "/api/promociones", promo ? "PATCH" : "POST", { ...f, descuento: Number(f.descuento.replace(",", ".")), activa });
    avisar(`Promoción guardada: ${f.nombre.trim()}`); onSaved();
  });
  return (
    <Panel titulo={promo ? "Editar promoción" : "Crear promoción"} sub={promo?.nombre} onClose={onClose} onSubmit={enviar} ocupado={ocupado} pie={<button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado}>{ocupado ? "Guardando…" : promo ? "Guardar cambios" : "Crear promoción"}</button>}>
      {error && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>}
      <Campo etiqueta="Nombre *"><input required maxLength={120} {...campo("nombre")} /></Campo>
      <Campo etiqueta="Descuento (%) *"><input required inputMode="decimal" pattern="\d{1,3}([.,]\d{1,2})?" title="Un número entre 0 y 100" {...campo("descuento")} /></Campo>
      <Campo etiqueta="Qué dice la promoción"><textarea maxLength={500} {...campo("descripcion")} /></Campo>
      <div className="flex flex-wrap gap-3">
        <Campo etiqueta="Desde" className="flex-[1_1_150px]"><input type="date" {...campo("fecha_inicio")} /></Campo>
        <Campo etiqueta="Hasta" className="flex-[1_1_150px]" ayuda="Incluye ese día"><input type="date" min={f.fecha_inicio || undefined} {...campo("fecha_fin")} /></Campo>
      </div>
      <div className="flex items-center gap-3"><div className="flex-1"><p className="font-semibold">Promoción activa</p><p className="chico">Se ve en la página pública y en la caja</p></div><Interruptor activo={activa} etiqueta="Promoción activa" onChange={setActiva} /></div>
    </Panel>
  );
}
