"use client";
/* eslint-disable @next/next/no-img-element */

import { Printer } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Panel } from "@/components/ui/ventanas";

const papel = "box-border w-[302px] bg-white px-3.5 pb-5 pt-4 text-[13px] leading-normal text-[#111]";

export const Linea = ({ a, b, fuerte, grande }: { a: ReactNode; b: ReactNode; fuerte?: boolean; grande?: boolean }) => <div className={`flex justify-between gap-2 tabular-nums ${grande ? "text-lg font-semibold" : fuerte ? "font-semibold" : ""}`}><span className="min-w-0 [overflow-wrap:anywhere]">{a}</span><span className="max-w-[65%] flex-none text-right">{b}</span></div>;
export const Corte = () => <div className="my-2.5 border-t border-dashed border-[#111]" />;

/** Vista previa e impresión en papel de 80 mm. */
export default function Ticket({ titulo, encabezado, children, extra, onClose }: { titulo: string; encabezado: string; children: ReactNode; extra?: ReactNode; onClose: () => void }) {
  const vista = useRef<HTMLDivElement>(null);
  const [alto, setAlto] = useState(0);
  // El largo del papel es el del contenido, para no gastar rollo.
  const medir = () => setAlto(Math.ceil((vista.current?.offsetHeight || 0) * 25.4 / 96) + 4);
  useEffect(() => {
    medir();
    document.body.classList.add("imprime-recibo");
    return () => document.body.classList.remove("imprime-recibo");
  }, []);
  const hoja = <>
    <div className="flex flex-col items-center text-center"><img src="/marca/logo-oliva.png" alt="Essence Spa" width={180} height={40} className="h-auto w-[180px] brightness-0" onLoad={medir} /><p className="mt-2.5 text-[15px] font-semibold">{encabezado}</p></div>
    <Corte />{children}
  </>;
  return <>
    <Panel titulo={titulo} sub="Para impresora de 80 mm" onClose={onClose} pie={<><button type="button" className="btn btn-pri btn-alto w-full" onClick={() => window.print()}><Printer size={18} strokeWidth={1.6} />Imprimir</button>{extra}</>}>
      <div className="flex justify-center rounded-[14px] bg-gris px-2 py-6"><div ref={vista} className={papel}>{hoja}</div></div>
    </Panel>
    {createPortal(<div className="recibo-impreso">{alto > 0 && <style>{`@page { size: 80mm ${alto}mm; margin: 0; }`}</style>}<div className={papel}>{hoja}</div></div>, document.body)}
  </>;
}
