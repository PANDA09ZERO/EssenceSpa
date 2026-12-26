"use client";
/* eslint-disable @next/next/no-img-element */

import { Image as Foto, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSupabase } from "@/components/layout/SupabaseProvider";
import { avisar, Aviso, Campo, Cargando, Encabezado, Interruptor, Mensaje, NoCargo } from "@/components/ui/piezas";
import { Dialogo, Panel } from "@/components/ui/ventanas";
import { plural } from "@/components/calendar/cita-utils";
import { supabase } from "@/lib/supabase";
import { pedir, useDatos, useGuardar } from "@/lib/usar-datos";
import { formatServiceName, normalizar, soles } from "@/lib/utils";

interface Servicio { id: string; nombre: string; descripcion: string | null; categoria: string | null; precio: number; duracion: number; imagen: string | null; estado: "activo" | "inactivo" }
interface Categoria { id: string; nombre: string; descripcion: string | null; icono: string | null }

const nombreCategoria = (s: Servicio) => s.categoria?.trim() || "Sin categoría";

export default function ServiciosPage() {
  const { user } = useSupabase();
  const admin = user?.role === "admin";
  const datos = useDatos<{ data: Servicio[] }>("/api/servicios");
  const categorias = useDatos<{ data: Categoria[] }>(admin ? "/api/categorias" : null);
  const [texto, setTexto] = useState("");
  const [ventana, setVentana] = useState<{ servicio: Servicio | null } | "categorias" | null>(null);
  const [cambiando, setCambiando] = useState("");
  const servicios = useMemo(() => datos.datos?.data || [], [datos.datos]);
  const visibles = servicios.filter((s) => (admin || s.estado === "activo") && normalizar(`${s.nombre} ${s.categoria || ""}`).includes(normalizar(texto)));
  const grupos = [...new Set(visibles.map(nombreCategoria))].sort((a, b) => a.localeCompare(b));
  const activos = servicios.filter((s) => s.estado === "activo").length, ocultos = servicios.length - activos;

  const mostrar = async (s: Servicio, activo: boolean) => {
    setCambiando(s.id);
    try {
      await pedir(`/api/servicios/${s.id}`, "PATCH", { ...s, estado: activo ? "activo" : "inactivo" });
      avisar(`${formatServiceName(s.nombre)} ${activo ? "ya se ve en la página pública" : "está oculto"}`);
      await datos.recargar();
    } catch (error) { avisar((error as Error).message); }
    setCambiando("");
  };

  return <>
    <Encabezado titulo="Servicios" sub={admin ? datos.datos && `${activos} a la venta${ocultos ? ` y ${plural(ocultos, "oculto", "ocultos")} en la página pública` : ""}` : "Lista de precios para consultar"}>
      {admin && <><button type="button" className="btn btn-pri max-md:px-3" disabled={!categorias.datos} onClick={() => setVentana({ servicio: null })}><Plus size={18} strokeWidth={1.6} />Agregar servicio</button><button type="button" className="btn btn-sec max-md:px-3" disabled={!categorias.datos} onClick={() => setVentana("categorias")}>Editar categorías</button></>}
    </Encabezado>
    {servicios.length > 0 && <Campo etiqueta="Buscar servicio" className="w-full max-w-[480px]"><input type="search" placeholder="Por ejemplo, gel" value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>}
    {datos.cargando ? <Cargando /> : datos.error && !datos.datos ? <NoCargo titulo="No se pudieron cargar los servicios" onRetry={datos.recargar}>{datos.error}</NoCargo>
      : visibles.length === 0 ? <div className="tarjeta"><Mensaje titulo={texto ? "No hay servicios con ese nombre" : "Aún no hay servicios"}>{texto ? "Prueba con otra palabra." : admin ? "Agrega el primero para poder agendarlo." : "Administración puede agregarlos."}</Mensaje></div>
      : grupos.map((grupo) => <section key={grupo}>
        <div className="mb-2 flex items-baseline justify-between"><h2 className="titulo-2">{grupo}</h2>{admin && <span aria-hidden="true" className="chico max-md:hidden">Visible</span>}</div>
        <ul className="lista">{visibles.filter((s) => nombreCategoria(s) === grupo).map((s) => {
          const nombre = formatServiceName(s.nombre);
          const texto = <><span className="text-base font-semibold [overflow-wrap:anywhere]">{nombre}</span><span className="chico">{s.duracion} min{s.estado === "activo" ? "" : ", oculto"}</span></>;
          return <li key={s.id} className="flex items-center gap-3 py-2.5 md:gap-[18px]">
            <span className="flex h-[52px] w-[52px] flex-none items-center justify-center overflow-hidden rounded-[10px] bg-oliva-suave">{s.imagen ? <img src={s.imagen} alt="" loading="lazy" className="h-full w-full object-cover" /> : <img src="/marca/e-oliva.png" alt="" className="h-[22px] opacity-50" />}</span>
            {admin ? <button type="button" className="flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-lg text-left" onClick={() => setVentana({ servicio: s })}>{texto}</button> : <div className="flex min-w-0 flex-1 flex-col">{texto}</div>}
            <span className="whitespace-nowrap text-base font-semibold tabular-nums">{soles(s.precio)}</span>
            {admin && <Interruptor activo={s.estado === "activo"} disabled={cambiando === s.id} etiqueta={`Mostrar ${nombre} en la página pública`} onChange={(v) => void mostrar(s, v)} />}
          </li>;
        })}</ul>
      </section>)}
    {ventana === "categorias" && <Categorias lista={categorias.datos?.data || []} servicios={servicios} onClose={() => setVentana(null)} onCambio={() => { void categorias.recargar(); void datos.recargar(); }} />}
    {ventana && ventana !== "categorias" && <ServicioForm servicio={ventana.servicio} categorias={[...new Set([...(categorias.datos?.data || []).map((c) => c.nombre), ...servicios.map((s) => s.categoria || "")].filter(Boolean))]} onClose={() => setVentana(null)} onSaved={() => { setVentana(null); void datos.recargar(); }} />}
  </>;
}

const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];

function ServicioForm({ servicio, categorias, onClose, onSaved }: { servicio: Servicio | null; categorias: string[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ nombre: servicio?.nombre || "", categoria: servicio?.categoria || "", precio: servicio ? String(servicio.precio) : "", duracion: servicio ? String(servicio.duracion) : "60", descripcion: servicio?.descripcion || "" });
  const [activo, setActivo] = useState(servicio?.estado !== "inactivo");
  const [foto, setFoto] = useState<File | null>(null);
  const [vista, setVista] = useState(servicio?.imagen || "");
  const [eliminar, setEliminar] = useState(false);
  const { ocupado, error, setError, guardar } = useGuardar();
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });

  useEffect(() => {
    if (!foto) return;
    const url = URL.createObjectURL(foto);
    setVista(url);
    return () => URL.revokeObjectURL(url);
  }, [foto]);

  const elegirFoto = (archivo?: File) => {
    if (!archivo) return;
    if (!TIPOS_FOTO.includes(archivo.type)) return setError("Esa foto no sirve. Usa una en JPG, PNG o WebP.");
    if (archivo.size > 5 * 1024 * 1024) return setError("La foto pesa más de 5 MB. Elige una más liviana.");
    setError(""); setFoto(archivo);
  };

  const enviar = (estado = activo ? "activo" : "inactivo") => guardar(async () => {
    let imagen = servicio?.imagen || null;
    if (foto) {
      const ruta = `${crypto.randomUUID()}.${foto.type.split("/")[1]}`;
      const { error: falla } = await supabase.storage.from("servicios").upload(ruta, foto, { cacheControl: "3600", contentType: foto.type, upsert: false });
      if (falla) throw new Error(`No se pudo subir la foto: ${falla.message}`);
      imagen = supabase.storage.from("servicios").getPublicUrl(ruta).data.publicUrl;
    }
    await pedir(servicio ? `/api/servicios/${servicio.id}` : "/api/servicios", servicio ? "PATCH" : "POST", { nombre: f.nombre.trim(), categoria: f.categoria, precio: Number(f.precio.replace(",", ".")), duracion: Number(f.duracion), descripcion: f.descripcion.trim() || null, imagen, estado });
    avisar(`${formatServiceName(f.nombre)}: ${estado === "inactivo" && servicio?.estado === "activo" ? "oculto" : "guardado"}`);
    onSaved();
  });

  return <>
    <Panel titulo={servicio ? "Editar servicio" : "Agregar servicio"} sub={servicio && formatServiceName(servicio.nombre)} onClose={onClose} onSubmit={() => void enviar()} ocupado={ocupado} pie={<>
      <button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado}>{ocupado ? "Guardando…" : servicio ? "Guardar cambios" : "Agregar servicio"}</button>
      {servicio && <button type="button" className="btn btn-link text-vino" disabled={ocupado} onClick={() => { setError(""); setEliminar(true); }}>Eliminar servicio</button>}
    </>}>
      {error && !eliminar && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>}
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-[120px] w-[120px] flex-none items-center justify-center overflow-hidden rounded-[14px] bg-oliva-suave">{vista ? <img src={vista} alt="Foto del servicio" className="h-full w-full object-cover" /> : <img src="/marca/e-oliva.png" alt="" className="h-11 opacity-50" />}</span>
        <div className="flex flex-col gap-2"><label className="btn btn-sec cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#B5831A]"><Foto size={18} strokeWidth={1.6} />{vista ? "Cambiar foto" : "Poner foto"}<input type="file" accept={TIPOS_FOTO.join()} className="sr-only" onChange={(e) => elegirFoto(e.target.files?.[0])} /></label><span className="chico">JPG, PNG o WebP, hasta 5 MB</span></div>
      </div>
      <Campo etiqueta="Nombre *"><input required maxLength={120} {...campo("nombre")} /></Campo>
      <Campo etiqueta="Categoría *"><select required {...campo("categoria")}><option value="">Elegir categoría</option>{categorias.map((c) => <option key={c} value={c}>{c.trim()}</option>)}</select></Campo>
      <div className="flex flex-wrap gap-3">
        <Campo etiqueta="Precio (S/) *" className="flex-[1_1_130px]"><input required inputMode="decimal" pattern="\d{1,5}([.,]\d{1,2})?" title="Un monto, por ejemplo 55 o 55.50" {...campo("precio")} /></Campo>
        <Campo etiqueta="Duración (minutos) *" className="flex-[1_1_130px]"><input type="number" required min={1} max={1440} step={1} inputMode="numeric" {...campo("duracion")} /></Campo>
      </div>
      <Campo etiqueta="Qué incluye"><textarea maxLength={1000} {...campo("descripcion")} /></Campo>
      <div className="flex items-center gap-3 border-t border-borde pt-3"><div className="flex-1"><p className="font-semibold">Mostrar en la página pública</p><p className="chico">Si lo ocultas, sigue en las citas anteriores</p></div><Interruptor activo={activo} etiqueta="Mostrar en la página pública" onChange={setActivo} /></div>
      {servicio && Number(f.precio.replace(",", ".")) !== Number(servicio.precio) && <Aviso titulo="Las citas ya agendadas conservan su precio">El precio nuevo vale para las próximas.</Aviso>}
    </Panel>
    {eliminar && servicio && <Dialogo titulo={`¿Eliminar ${formatServiceName(servicio.nombre).toLocaleLowerCase("es")}?`} volver="No eliminar" confirmar={error ? "Ocultar servicio" : "Eliminar servicio"} tono={error ? "btn-pri" : "btn-dan"} ocupado={ocupado} onClose={() => { setError(""); setEliminar(false); }}
      onConfirm={() => error ? void enviar("inactivo") : void guardar(async () => { await pedir(`/api/servicios/${servicio.id}`, "DELETE"); avisar(`Servicio eliminado: ${formatServiceName(servicio.nombre)}`); onSaved(); })}>
      {error ? <Aviso tipo="mal" titulo="No se eliminó">{error}</Aviso> : <p>Se borrará de la lista y de la página pública, y no se podrá recuperar. Si solo quieres dejar de ofrecerlo por un tiempo, es mejor ocultarlo.</p>}
    </Dialogo>}
  </>;
}

function Categorias({ lista, servicios, onClose, onCambio }: { lista: Categoria[]; servicios: Servicio[]; onClose: () => void; onCambio: () => void }) {
  const [nueva, setNueva] = useState("");
  const [editando, setEditando] = useState<Categoria | null>(null);
  const [eliminando, setEliminando] = useState<Categoria | null>(null);
  const { ocupado, error, setError, guardar } = useGuardar();
  const cuantos = (c: Categoria) => servicios.filter((s) => s.categoria === c.nombre).length;
  const agregar = () => guardar(async () => { await pedir("/api/categorias", "POST", { nombre: nueva }); avisar(`Categoría agregada: ${nueva.trim()}`); setNueva(""); onCambio(); });
  const renombrar = () => editando && guardar(async () => { await pedir(`/api/categorias/${editando.id}`, "PATCH", editando); avisar("Nombre cambiado"); setEditando(null); onCambio(); });

  return <>
    <Panel titulo="Categorías" sub="Así se agrupan los servicios en la página pública" onClose={onClose} onSubmit={() => void (editando ? renombrar() : agregar())} ocupado={ocupado} pie={<button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado}>{ocupado ? "Guardando…" : editando ? "Guardar nombre" : "Agregar categoría"}</button>}>
      {error && !eliminando && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>}
      <ul className="m-0 list-none p-0">{lista.map((c) => <li key={c.id} className="flex items-center gap-1 border-b border-borde py-2">
        {editando?.id === c.id
          ? <><Campo etiqueta={`Nombre nuevo de ${c.nombre.trim()}`} className="flex-1"><input required maxLength={120} value={editando.nombre} onChange={(e) => setEditando({ ...editando, nombre: e.target.value })} /></Campo><button type="button" className="btn btn-link self-end" onClick={() => { setEditando(null); setError(""); }}>Cancelar</button></>
          : <><div className="min-w-0 flex-1"><p className="text-base font-semibold">{c.nombre.trim()}</p><p className="chico">{plural(cuantos(c), "servicio", "servicios")}</p></div>
            <button type="button" className="btn-icono" aria-label={`Cambiar nombre de ${c.nombre.trim()}`} onClick={() => { setError(""); setEditando(c); }}><Pencil size={16} strokeWidth={1.6} /></button>
            <button type="button" className="btn-icono text-vino disabled:opacity-40" disabled={cuantos(c) > 0} aria-label={`Eliminar ${c.nombre.trim()}`} onClick={() => { setError(""); setEliminando(c); }}><Trash2 size={16} strokeWidth={1.6} /></button></>}
      </li>)}</ul>
      <p className="chico">Para eliminar una categoría, primero mueve sus servicios a otra.</p>
      {!editando && <Campo etiqueta="Categoría nueva"><input required maxLength={120} value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Por ejemplo, Tratamientos" /></Campo>}
    </Panel>
    {eliminando && <Dialogo titulo={`¿Eliminar la categoría ${eliminando.nombre.trim()}?`} volver="Mantener" confirmar="Eliminar categoría" ocupado={ocupado} onClose={() => { setError(""); setEliminando(null); }} onConfirm={() => guardar(async () => { await pedir(`/api/categorias/${eliminando.id}`, "DELETE"); avisar("Categoría eliminada"); setEliminando(null); onCambio(); })}><p>No tiene servicios. Podrás crearla otra vez si la necesitas.</p>{error && <Aviso tipo="mal" titulo="No se eliminó">{error}</Aviso>}</Dialogo>}
  </>;
}
