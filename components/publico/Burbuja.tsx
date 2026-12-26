"use client";

import { ShoppingBag } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { soles } from "@/lib/utils";

const MARGEN = 8;

/** Selección flotante: se arrastra con el dedo, el mouse o las flechas, sin salir de la pantalla. */
export default function Burbuja({ cantidad, total, onOpen }: { cantidad: number; total: number; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const pos = useRef({ x: 0, y: 0 });
  const arrastro = useRef(false);

  const mover = (x: number, y: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const limitar = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
    pos.current = {
      x: limitar(x, MARGEN - (r.left - pos.current.x), clientWidth - MARGEN - (r.right - pos.current.x)),
      y: limitar(y, MARGEN - (r.top - pos.current.y), clientHeight - MARGEN - (r.bottom - pos.current.y)),
    };
    el.style.transform = `translate(${pos.current.x}px, ${pos.current.y}px)`;
  };

  // Al girar el celular o cambiar el total, la burbuja vuelve a quedar dentro.
  useEffect(() => {
    const ajustar = () => mover(pos.current.x, pos.current.y);
    ajustar();
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, [cantidad, total]);

  const tomar = (event: PointerEvent) => {
    if (event.button) return;
    const inicio = { x: event.clientX, y: event.clientY, ...{ px: pos.current.x, py: pos.current.y } };
    arrastro.current = false;
    const seguir = (e: globalThis.PointerEvent) => {
      const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
      if (!arrastro.current && Math.hypot(dx, dy) < 6) return;
      arrastro.current = true;
      mover(inicio.px + dx, inicio.py + dy);
    };
    const noFoto = (e: DragEvent) => e.preventDefault(); // si no, el navegador arrastra la foto de debajo
    const soltar = () => {
      window.removeEventListener("pointermove", seguir); window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar); window.removeEventListener("dragstart", noFoto);
    };
    window.addEventListener("pointermove", seguir); window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar); window.addEventListener("dragstart", noFoto);
  };

  const teclas = (event: KeyboardEvent) => {
    const paso = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
    if (!paso) return;
    event.preventDefault();
    mover(pos.current.x + paso[0], pos.current.y + paso[1]);
  };

  return (
    <button
      ref={ref}
      type="button"
      onPointerDown={tomar}
      onKeyDown={teclas}
      onClick={() => { if (arrastro.current) arrastro.current = false; else onOpen(); }}
      aria-label={`Revisar mi selección: ${cantidad} ${cantidad === 1 ? "servicio" : "servicios"}, ${soles(total)}. Se mueve arrastrando o con las flechas.`}
      className="fixed bottom-[calc(20px+env(safe-area-inset-bottom))] right-5 z-40 flex h-[60px] cursor-grab touch-none select-none items-center gap-5 whitespace-nowrap rounded-full border-2 border-[#F7F5EC] bg-oliva px-[22px] text-white shadow-[0_6px_20px_rgb(50_48_26/32%)] active:cursor-grabbing"
    >
      <span className="relative flex"><ShoppingBag aria-hidden="true" size={26} strokeWidth={1.6} /><span className="absolute -right-3 -top-2.5 h-[22px] min-w-[22px] rounded-full bg-luz px-1.5 text-center text-[13px] font-semibold leading-[22px] text-tinta">{cantidad}</span></span>
      <span className="text-base font-semibold tabular-nums">{soles(total)}</span>
    </button>
  );
}
