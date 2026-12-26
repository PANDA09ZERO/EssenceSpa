"use client";

import { X } from "lucide-react";
import { type FormEvent, type ReactNode, useId, useLayoutEffect, useRef } from "react";

// <dialog> nativo: atrapa el foco, cierra con Escape y devuelve el foco al salir.
function useDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Chrome puede cerrarlo solo con un segundo Escape; onClose avisa para no dejarlo abierto en React.
    return () => dialog.close();
  }, []);
  return ref;
}

interface PanelProps {
  titulo: string;
  sub?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  pie?: ReactNode;
  /** Si se indica, el panel es un formulario y no se cierra tocando fuera. */
  onSubmit?: () => void;
  ocupado?: boolean;
}

/** Panel lateral en computadora, pantalla completa en celular. */
export function Panel({ titulo, sub, onClose, children, pie, onSubmit, ocupado = false }: PanelProps) {
  const ref = useDialog();
  const id = useId();
  const cerrar = () => { if (!ocupado) onClose(); };
  const contenido = <>
    <header className="flex items-start justify-between gap-3 border-b border-borde py-4 pl-4 pr-2 md:pb-4 md:pl-7 md:pr-4 md:pt-6">
      <div className="min-w-0 self-center">
        <h2 id={id} tabIndex={-1} autoFocus className="titulo-2 !outline-none [overflow-wrap:anywhere]">{titulo}</h2>
        {sub && <p className="texto mt-1">{sub}</p>}
      </div>
      <button type="button" className="btn-icono" aria-label="Cerrar" onClick={cerrar}><X size={20} strokeWidth={1.6} /></button>
    </header>
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 py-5 md:px-7 md:py-6">{children}</div>
    {pie && <footer className="flex flex-col gap-2.5 border-t border-borde px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3.5 md:px-7 md:pb-6 md:pt-4">{pie}</footer>}
  </>;
  return (
    <dialog
      ref={ref}
      className="panel"
      aria-labelledby={id}
      onCancel={(event) => { event.preventDefault(); if (event.target === ref.current) cerrar(); }}
      onClose={(event) => { if (event.target === ref.current && !ref.current.open) onClose(); }}
      onClick={(event) => { if (event.target === ref.current && !onSubmit) cerrar(); }}
    >
      {onSubmit
        ? <form className="flex h-full flex-col" noValidate={false} onSubmit={(event: FormEvent) => { event.preventDefault(); if (!ocupado) onSubmit(); }}>{contenido}</form>
        : <div className="flex h-full flex-col">{contenido}</div>}
    </dialog>
  );
}

/** Confirmación centrada. El foco empieza en la opción segura. */
export function Dialogo({ titulo, children, onClose, volver = "Volver", confirmar, onConfirm, ocupado = false, tono = "btn-dan" }: {
  titulo: string; children: ReactNode; onClose: () => void; volver?: string; confirmar?: string; onConfirm?: () => void; ocupado?: boolean; tono?: string;
}) {
  const ref = useDialog();
  const id = useId();
  return (
    <dialog ref={ref} role="alertdialog" className="dialogo" aria-labelledby={id} onClose={() => { if (ref.current && !ref.current.open) onClose(); }} onCancel={(event) => { event.preventDefault(); if (!ocupado) onClose(); }}>
      <div className="flex flex-col gap-4">
        <h2 id={id} className="titulo-2">{titulo}</h2>
        <div className="texto flex flex-col gap-3 !text-base">{children}</div>
        <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:justify-end">
          <button type="button" autoFocus className={confirmar ? "btn btn-sec" : "btn btn-pri"} disabled={ocupado} onClick={onClose}>{volver}</button>
          {confirmar && <button type="button" className={`btn ${tono}`} disabled={ocupado} onClick={onConfirm}>{ocupado ? "Un momento…" : confirmar}</button>}
        </div>
      </div>
    </dialog>
  );
}
