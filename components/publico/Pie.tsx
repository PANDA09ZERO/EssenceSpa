import Link from "next/link";
import { Facebook, Instagram, MapPin, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import Logo from "@/components/layout/Logo";
import { FACEBOOK_URL, INSTAGRAM_URL, MAPS_URL, WHATSAPP_URL } from "@/lib/contacto";

const LUZ = "M0 60 C180 60 220 14 400 20 C580 26 600 92 780 84 C940 77 980 18 1120 22 C1270 26 1310 66 1440 52";
const enlace = "inline-flex min-h-11 items-center gap-2.5 text-base text-[#DAD7C6] no-underline underline-offset-4 hover:underline";
const externo = { target: "_blank", rel: "noreferrer" };

function Columna({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <div className="flex flex-[1_1_100%] flex-col items-center text-center md:flex-[1_1_220px]"><h2 className="mb-2 text-[22px] leading-tight">{titulo}</h2>{children}</div>;
}

export default function Pie({ promociones }: { promociones: boolean }) {
  return (
    <footer className="relative overflow-hidden bg-tinta text-[#F7F5EC]">
      <svg aria-hidden="true" viewBox="0 0 1440 110" preserveAspectRatio="none" className="mt-6 block h-[70px] w-full overflow-visible md:mt-9 md:h-[110px]" fill="none">
        {([["#F2C14E", 46, .06], ["#F2C14E", 26, .1], ["#FFE3A0", 11, .35], ["#FFF6DC", 4, 1]] as const).map(([color, ancho, opacidad]) => <path key={ancho} d={LUZ} stroke={color} strokeWidth={ancho} opacity={opacidad} vectorEffect="non-scaling-stroke" />)}
      </svg>
      <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-10 px-5 pb-28 pt-7 md:gap-14 md:px-12 md:pb-10 md:pt-9">
        <div className="flex flex-col items-center gap-[18px] text-center">
          <Logo claro className="w-[270px] md:w-[520px]" />
          <p className="text-[17px] leading-normal text-[#DAD7C6] [text-wrap:balance] md:text-[19px]">Uñas, cejas y pestañas. Escríbenos y buscamos tu hora.</p>
          <a href={WHATSAPP_URL} {...externo} className="btn btn-alto bg-[#F7F5EC] px-[26px] text-tinta"><MessageCircle aria-hidden="true" size={18} strokeWidth={1.6} />Reservar por WhatsApp</a>
        </div>
        <div className="flex w-full flex-wrap justify-center gap-9 md:gap-12">
          <Columna titulo="Servicios"><a href="#servicios" className={enlace}>Servicios y precios</a>{promociones && <a href="#promociones" className={enlace}>Promociones</a>}</Columna>
          <Columna titulo="Visítanos"><a href={MAPS_URL} {...externo} className={enlace}><MapPin aria-hidden="true" size={18} strokeWidth={1.6} />Abrir en Google Maps</a></Columna>
          <Columna titulo="Síguenos">
            <a href={INSTAGRAM_URL} {...externo} className={enlace}><Instagram aria-hidden="true" size={18} strokeWidth={1.6} />Instagram</a>
            <a href={FACEBOOK_URL} {...externo} className={enlace}><Facebook aria-hidden="true" size={18} strokeWidth={1.6} />Facebook</a>
          </Columna>
        </div>
        <div className="flex w-full flex-col items-center justify-between gap-1 border-t border-[#55533A] pt-3 text-sm text-[#DAD7C6] md:flex-row">
          <span>© 2026 Essence Spa</span>
          <Link href="/login" className="flex min-h-11 items-center text-[#DAD7C6] underline underline-offset-4">Ingreso del equipo</Link>
        </div>
      </div>
    </footer>
  );
}
