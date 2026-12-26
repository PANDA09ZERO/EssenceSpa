import Link from "next/link";
import { MessageCircle } from "lucide-react";
import Logo from "@/components/layout/Logo";
import { Ola } from "@/components/ui/piezas";
import { WHATSAPP_URL } from "@/lib/contacto";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh grid-rows-[1fr_auto_1fr] justify-items-center overflow-hidden bg-pared px-5 py-7 text-center md:px-12 md:py-10">
      <Link href="/" className="flex min-h-11 items-start self-start"><Logo className="w-[170px] md:w-[210px]" /></Link>
      <div className="flex max-w-[640px] flex-col items-center gap-5">
        <h1 className="font-titulo text-[42px] leading-[1.04] [text-wrap:balance] md:text-[68px]">Esta página no existe</h1>
        <p className="text-lg [text-wrap:balance]">Puede que el enlace esté mal escrito o que la página haya cambiado.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/#servicios" className="btn btn-pri btn-alto">Ver servicios y precios</Link>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn btn-sec btn-alto"><MessageCircle size={18} strokeWidth={1.6} />Escribir por WhatsApp</a>
        </div>
      </div>
      <div className="w-[calc(100%+96px)] self-end"><Ola alto={60} /></div>
    </main>
  );
}
