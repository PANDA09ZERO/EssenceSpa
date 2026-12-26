"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { avisar, Aviso, Campo } from "@/components/ui/piezas";
import { Dialogo, Panel } from "@/components/ui/ventanas";
import { formatDayLabel, limaDateKey } from "@/lib/lima-time";
import { pedir, useGuardar } from "@/lib/usar-datos";
import { cn, horaDe, soles } from "@/lib/utils";
import Ticket, { Corte, Linea } from "./Ticket";
import { aMonto, nombreMetodo, redondear, totalesDe, type Cierre, type Movimiento } from "./tipos";

export const Datos = ({ filas }: { filas: [string, React.ReactNode][] }) => <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-base">{filas.map(([a, b]) => <div key={a} className="contents"><dt className="text-tinta-suave">{a}</dt><dd className="m-0 text-right tabular-nums [overflow-wrap:anywhere]">{b}</dd></div>)}</dl>;
const cuadre = (d: number) => (Math.abs(d) < 0.01 ? "Cuadra exacto" : `${d < 0 ? "Faltan" : "Sobran"} ${soles(Math.abs(d))}`);

/** Cierra la caja de un día, o muestra e imprime el cierre ya guardado. */
export default function CierrePanel({ fecha, movimientos, cierre, onClose, onCambio }: { fecha: string; movimientos: Movimiento[]; cierre: Cierre | null; onClose: () => void; onCambio: () => void }) {
  const [contado, setContado] = useState("");
  const [nota, setNota] = useState("");
  const [vista, setVista] = useState<"ver" | "reabrir" | "imprimir">("ver");
  const { ocupado, error, guardar } = useGuardar();
  const t = totalesDe(movimientos);
  const fallo = error && <Aviso tipo="mal" titulo="No se guardó">{error}</Aviso>;

  if (cierre) {
    const quien = cierre.cerrado_por_nombre || cierre.cerrado_por_email || "el equipo";
    const cambio = Math.abs(Number(cierre.total_ingresos) - t.entro) > 0.009 || Math.abs(Number(cierre.total_egresos) - t.salio) > 0.009;
    const diferencia = cierre.diferencia === null ? null : Number(cierre.diferencia);
    const metodos = Object.entries(cierre.totales_metodo || {});
    if (vista === "imprimir") return (
      <Ticket titulo="Resumen del cierre" encabezado="Cierre de caja" onClose={() => setVista("ver")}>
        <Linea a="Día" b={formatDayLabel(fecha)} /><Linea a="Cerró" b={quien} /><Linea a="Hora" b={horaDe(cierre.created_at)} />
        <Corte /><p className="font-semibold">Entró</p>
        {metodos.filter(([, m]) => m.ingresos > 0).map(([id, m]) => <Linea key={id} a={nombreMetodo(id)} b={soles(m.ingresos).slice(3)} />)}
        <Linea a="Total que entró" b={soles(cierre.total_ingresos)} fuerte />
        <Corte /><p className="font-semibold">Salió</p>
        {metodos.filter(([, m]) => m.egresos > 0).map(([id, m]) => <Linea key={id} a={nombreMetodo(id)} b={soles(m.egresos).slice(3)} />)}
        <Linea a="Total que salió" b={soles(cierre.total_egresos)} fuerte />
        <Corte /><Linea a="Queda" b={soles(cierre.balance)} grande />
        <Corte /><Linea a="Efectivo esperado" b={soles(cierre.efectivo_esperado).slice(3)} />
        <Linea a="Efectivo contado" b={cierre.efectivo_contado === null ? "No se contó" : soles(cierre.efectivo_contado).slice(3)} />
        {diferencia !== null && <Linea a="Diferencia" b={cuadre(diferencia)} fuerte />}
        {cierre.observaciones && <p className="mt-2 [overflow-wrap:anywhere]">Nota: {cierre.observaciones}</p>}
        <p className="mt-11 border-t border-[#111] pt-1 text-center">Firma</p>
      </Ticket>
    );
    return <>
      <Panel titulo="La caja está cerrada" sub={`${formatDayLabel(fecha)}. La cerró ${quien} a las ${horaDe(cierre.created_at)}${limaDateKey(cierre.created_at) === fecha ? "" : " de otro día"}`} onClose={onClose} pie={<>
        <button type="button" className="btn btn-pri btn-alto w-full" onClick={() => setVista("imprimir")}><Printer size={18} strokeWidth={1.6} />Ver resumen para imprimir</button>
        <button type="button" className="btn btn-sec w-full" onClick={() => setVista("reabrir")}>Reabrir la caja</button>
      </>}>
        {cambio && <Aviso tipo="ojo" titulo="Hubo movimientos después del cierre">Los totales guardados ya no coinciden. Reabre la caja y vuelve a cerrarla.</Aviso>}
        <Datos filas={[["Entró", soles(cierre.total_ingresos)], ["Salió", soles(cierre.total_egresos)], ["Queda", soles(cierre.balance)], ["Efectivo esperado", soles(cierre.efectivo_esperado)], ["Efectivo contado", cierre.efectivo_contado === null ? "No se contó" : soles(cierre.efectivo_contado)]]} />
        {diferencia !== null && <Aviso tipo={diferencia < -0.009 ? "mal" : "ok"} titulo={`${cuadre(diferencia)}${Math.abs(diferencia) < 0.01 ? "" : " en efectivo"}`} />}
        {cierre.observaciones && <p className="texto">Nota: {cierre.observaciones}</p>}
      </Panel>
      {vista === "reabrir" && <Dialogo titulo="¿Reabrir la caja?" volver="Dejarla cerrada" confirmar="Reabrir caja" ocupado={ocupado} onClose={() => setVista("ver")} onConfirm={() => guardar(async () => { await pedir(`/api/caja/cierre?fecha=${fecha}`, "DELETE"); avisar("Caja reabierta"); onCambio(); onClose(); })}><p>Se borrará el cierre guardado, con el efectivo contado y la nota. Los cobros y egresos se conservan, y tendrás que cerrar otra vez.</p>{fallo}</Dialogo>}
    </>;
  }

  const esperado = redondear(t.efectivoEntro - t.efectivoSalio);
  const n = contado.trim() ? aMonto(contado) : null;
  const malo = n !== null && Number.isNaN(n), diferencia = n === null || malo ? null : redondear(n - esperado);
  return (
    <Panel titulo="Cerrar la caja" sub={formatDayLabel(fecha)} onClose={onClose} ocupado={ocupado} onSubmit={() => { if (!malo) void guardar(async () => { await pedir("/api/caja/cierre", "POST", { fecha, efectivo_contado: n, observaciones: nota.trim() || null }); avisar("Caja cerrada"); onCambio(); }); }} pie={<button type="submit" className="btn btn-pri btn-alto w-full" disabled={ocupado || malo}>{ocupado ? "Cerrando…" : "Cerrar caja"}</button>}>
      {fallo}
      <Datos filas={[["Entró", soles(t.entro)], ["Salió", soles(t.salio)], ["Queda", soles(t.entro - t.salio)]]} />
      <div className="rounded-[14px] bg-oliva-suave p-4"><p className="text-[13px]">En el cajón debería haber</p><p className="text-[28px] font-semibold leading-tight tabular-nums">{soles(esperado)}</p><p className="text-[13px]">{soles(t.efectivoEntro)} que entró en efectivo menos {soles(t.efectivoSalio)} que salió{esperado < 0 && ". No cuenta el dinero que ya había en el cajón"}</p></div>
      <Campo etiqueta="¿Cuánto efectivo contaste? (S/)"><input inputMode="decimal" placeholder="0.00" value={contado} onChange={(e) => setContado(e.target.value)} /></Campo>
      <p role="status" className={cn("rounded-xl px-4 py-3.5 text-base font-semibold", malo || (diferencia !== null && diferencia < 0) ? "bg-vino-suave text-vino" : "bg-oliva-suave")}>{malo ? "Escribe un monto válido, por ejemplo 80.00." : diferencia === null ? "Puedes cerrar sin contar, pero no sabrás si falta dinero." : `${cuadre(diferencia)}.`}</p>
      <Campo etiqueta="Nota del cierre"><textarea maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} /></Campo>
    </Panel>
  );
}
