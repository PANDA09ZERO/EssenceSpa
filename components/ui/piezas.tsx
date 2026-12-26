"use client";

import { Check, CheckCheck, CircleAlert, CircleCheck, Clock3, Ban, Hand, Info, RefreshCw, TriangleAlert, type LucideIcon } from "lucide-react";
import { cloneElement, type ReactElement, type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { WorkerColor } from "@/components/calendar/worker-colors";
import { cn } from "@/lib/utils";

/** La línea de luz de la pared del local: solo marca el momento actual y la entrada de la marca. */
export function Ola({ alto = 16, className }: { alto?: number; className?: string }) {
  const y = (v: number) => (v * alto).toFixed(1);
  const puntos = [[0, .7], [120, .2], [250, .75], [420, .25], [550, .8], [720, .15], [860, .65], [1000, .3]];
  const d = puntos.slice(1).reduce((ruta, [x, v], i) => {
    const [x0, v0] = puntos[i];
    return `${ruta} C${(x + x0) / 2} ${y(v0)} ${(x + x0) / 2} ${y(v)} ${x} ${y(v)}`;
  }, `M0 ${y(.7)}`);
  return (
    <svg aria-hidden="true" viewBox={`0 0 1000 ${alto}`} preserveAspectRatio="none" height={alto} className={cn("block w-full overflow-visible", className)} fill="none" strokeLinecap="round">
      <path d={d} stroke="#FBF0D2" strokeWidth="9" vectorEffect="non-scaling-stroke" />
      <path d={d} stroke="#DFA52B" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export const iniciales = (nombre: string) => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]).join("").toUpperCase();

export function Una({ nombre, color, ancho = 32 }: { nombre?: string | null; color?: WorkerColor; ancho?: number }) {
  return (
    <span aria-hidden="true" className="una inline-flex flex-none items-center justify-center font-semibold" style={{ width: ancho, height: Math.round(ancho * 1.25), background: color?.solid || "#32301A", color: color?.ink || "#FFF", fontSize: Math.max(12, Math.round(ancho * .36)) }}>
      {ancho < 28 ? "" : nombre ? iniciales(nombre) : "?"}
    </span>
  );
}

const ESTADOS: Record<string, [string, LucideIcon, string]> = {
  pendiente: ["Por confirmar", Clock3, "bg-[#EFEEE6] text-tinta"],
  confirmada: ["Confirmada", Check, "bg-oliva-suave text-oliva"],
  en_progreso: ["En atención", Hand, "bg-luz-suave text-luz-texto"],
  completada: ["Atendida", CheckCheck, "bg-[#EFEEE6] text-tinta-suave"],
  cobrada: ["Atendida y cobrada", CheckCheck, "bg-[#EFEEE6] text-tinta-suave"],
  cancelada: ["Cancelada", Ban, "bg-vino-suave text-vino"],
};
export const nombreEstado = (estado: string) => ESTADOS[estado]?.[0] || estado;
export function IconoEstado({ estado, size = 15 }: { estado: string; size?: number }) {
  const Icono = ESTADOS[estado]?.[1] || Clock3;
  return <Icono aria-hidden="true" size={size} strokeWidth={1.8} className="flex-none" />;
}
export function Estado({ estado, className }: { estado: string; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-[13px] font-medium", ESTADOS[estado]?.[2], className)}><IconoEstado estado={estado} size={14} />{nombreEstado(estado)}</span>;
}

const AVISOS = {
  info: ["bg-oliva-suave text-tinta", Info], ok: ["bg-oliva-suave text-oliva", CircleCheck],
  ojo: ["bg-luz-suave text-luz-texto", TriangleAlert], mal: ["bg-vino-suave text-vino", CircleAlert],
} as const;
export function Aviso({ tipo = "info", titulo, children }: { tipo?: keyof typeof AVISOS; titulo: ReactNode; children?: ReactNode }) {
  const [clase, Icono] = AVISOS[tipo];
  const ref = useRef<HTMLDivElement>(null);
  // Un error puede salir arriba de un formulario largo, fuera de la vista.
  useEffect(() => { if (tipo === "mal") ref.current?.scrollIntoView({ block: "nearest" }); }, [tipo, titulo, children]);
  return (
    <div ref={ref} role={tipo === "mal" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-xl px-4 py-3.5 text-sm leading-[1.45]", clase)}>
      <Icono aria-hidden="true" size={20} strokeWidth={1.6} className="flex-none" />
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]"><strong className="font-semibold">{titulo}</strong>{children && <div>{children}</div>}</div>
    </div>
  );
}

/** Etiqueta, ayuda y error unidos al campo que envuelven. */
export function Campo({ etiqueta, ayuda, error, oculta, className, children }: { etiqueta: string; ayuda?: ReactNode; error?: string; oculta?: boolean; className?: string; children: ReactElement<Record<string, unknown>> }) {
  const id = useId();
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className={oculta ? "sr-only" : "etiqueta"}>{etiqueta}</label>
      {cloneElement(children, { id, className: cn("campo", children.props.className as string), "aria-describedby": ayuda || error ? `${id}-a` : undefined, "aria-invalid": error ? true : undefined })}
      {(error || ayuda) && <p id={`${id}-a`} className={cn("chico mt-1.5", error && "flex items-center gap-1.5 !text-vino")}>{error ? <><CircleAlert aria-hidden="true" size={16} />{error}</> : ayuda}</p>}
    </div>
  );
}

export function Interruptor({ activo, etiqueta, onChange, disabled }: { activo: boolean; etiqueta: string; onChange: (activo: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} disabled={disabled} onClick={() => onChange(!activo)} className="flex h-11 w-[52px] flex-none items-center justify-center rounded-lg disabled:opacity-60">
      <span aria-hidden="true" className={cn("relative block h-[26px] w-11 rounded-full transition-colors duration-150", activo ? "bg-oliva" : "bg-[#8D8B78]")}>
        <span className={cn("absolute left-[3px] top-[3px] h-5 w-5 rounded-full bg-white transition-transform duration-150", activo && "translate-x-[18px]")} />
      </span>
    </button>
  );
}

export function Encabezado({ titulo, sub, children }: { titulo: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0"><h1 className="titulo-1 [overflow-wrap:anywhere]">{titulo}</h1>{sub && <p className="texto mt-1.5">{sub}</p>}</div>
      {children && <div className="flex w-full flex-wrap items-center gap-2.5 md:w-auto [&>.btn]:flex-1 md:[&>.btn]:flex-none">{children}</div>}
    </div>
  );
}

/** Lista vacía, sin resultados o con error: qué pasa y qué se puede hacer. */
export function Mensaje({ titulo, children, accion }: { titulo: string; children?: ReactNode; accion?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 px-4 py-10 text-center [text-wrap:balance]"><h2 className="titulo-2">{titulo}</h2>{children && <p className="texto max-w-[44ch] !text-base">{children}</p>}{accion}</div>;
}
export function NoCargo({ titulo, children, onRetry }: { titulo: string; children?: ReactNode; onRetry: () => void }) {
  return <div role="alert"><Mensaje titulo={titulo} accion={<button type="button" className="btn btn-sec" onClick={onRetry}><RefreshCw size={18} strokeWidth={1.6} />Volver a intentar</button>}>{children || "Revisa el internet y vuelve a intentar."}</Mensaje></div>;
}
export function Cargando({ filas = 5 }: { filas?: number }) {
  return (
    <div role="status"><span className="sr-only">Cargando</span>
      {Array.from({ length: filas }, (_, i) => <div key={i} className="flex items-center gap-3.5 border-t border-borde py-4"><span className="hueso h-10 w-10 flex-none" /><span className="flex flex-1 flex-col gap-2"><span className="hueso h-3.5" style={{ width: `${[70, 55, 62, 48][i % 4]}%` }} /><span className="hueso h-3" style={{ width: `${[45, 35, 40, 30][i % 4]}%` }} /></span><span className="hueso h-3.5 w-16 flex-none" /></div>)}
    </div>
  );
}

/** Aviso breve al guardar. */
export const avisar = (texto: string) => window.dispatchEvent(new CustomEvent("essence-aviso", { detail: texto }));
export function AvisoFlotante() {
  const [texto, setTexto] = useState("");
  useEffect(() => {
    let timer = 0;
    const mostrar = (event: Event) => { setTexto((event as CustomEvent<string>).detail); window.clearTimeout(timer); timer = window.setTimeout(() => setTexto(""), 5000); };
    window.addEventListener("essence-aviso", mostrar);
    return () => { window.removeEventListener("essence-aviso", mostrar); window.clearTimeout(timer); };
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(92px+env(safe-area-inset-bottom))] z-50 md:bottom-auto md:left-1/2 md:right-auto md:top-6 md:w-[420px] md:-translate-x-1/2">
      {texto && <div className="aviso-flotante flex items-center gap-3 rounded-xl bg-tinta px-4 py-3.5 text-[15px] leading-snug text-white"><CircleCheck aria-hidden="true" size={20} strokeWidth={1.6} className="flex-none" />{texto}</div>}
    </div>
  );
}
