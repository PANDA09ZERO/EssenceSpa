"use client";

import Image from "next/image";
import { Clock3, MapPin, Menu, MessageCircle, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import Logo from "@/components/layout/Logo";
import Burbuja from "@/components/publico/Burbuja";
import Pie from "@/components/publico/Pie";
import { Campo, Mensaje } from "@/components/ui/piezas";
import { Panel } from "@/components/ui/ventanas";
import { MAPS_URL, WHATSAPP_URL } from "@/lib/contacto";
import { cn, formatServiceName as nombre, normalizar, soles } from "@/lib/utils";
import cabina from "@/public/local/cabina.jpg";
import entrada from "@/public/local/entrada.jpg";
import sala from "@/public/local/sala.jpg";
import type { PublicPromotion, PublicService } from "./page";

const externo = { target: "_blank", rel: "noreferrer" };
const LUZ = "M0 640 C120 640 150 560 260 566 C380 572 400 668 520 650 C610 638 600 300 720 272";

/** S/ 55, o S/ 55.50 cuando tiene céntimos. */
const precio = (monto: number) => (Number.isInteger(Number(monto)) ? `S/\u00a0${Number(monto).toLocaleString("en-US")}` : soles(monto));
const fechaLarga = (fecha: string) => new Date(`${fecha.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const unir = (partes: string[]) => new Intl.ListFormat("es", { type: "conjunction" }).format(partes);
function duracion(minutos: number) {
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return [h && `${h} ${h === 1 ? "hora" : "horas"}`, m && `${m} min`].filter(Boolean).join(" ");
}

function Foto({ servicio, className }: { servicio: PublicService; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden bg-oliva-suave", className)}>
      {servicio.imagen
        ? <Image src={servicio.imagen} alt="" fill sizes="(max-width: 768px) 520px, 25vw" unoptimized className="object-cover" />
        // eslint-disable-next-line @next/next/no-img-element
        : <span className="flex h-full items-center justify-center"><img src="/marca/e-oliva.png" alt="" className="h-11 opacity-45" /></span>}
    </span>
  );
}

export default function PublicCatalog({ services, promotions, dataUnavailable }: { services: PublicService[]; promotions: PublicPromotion[]; dataUnavailable: boolean }) {
  const [menu, setMenu] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [tipo, setTipo] = useState("Todos");
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [promoId, setPromoId] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<PublicService | null>(null);
  const [verSeleccion, setVerSeleccion] = useState(false);
  const [dia, setDia] = useState("");

  const tipos = useMemo(() => ["Todos", ...new Set(services.map((s) => s.categoria?.trim()).filter((c): c is string => Boolean(c)))], [services]);
  const lista = useMemo(() => services.filter((s) => (tipo === "Todos" || s.categoria?.trim() === tipo) && normalizar(`${s.nombre} ${s.descripcion || ""}`).includes(normalizar(busqueda))), [services, tipo, busqueda]);
  const seleccion = services.filter((s) => elegidos.includes(s.id));
  const promo = promotions.find((p) => p.id === promoId) || null;
  const descuento = promo ? Math.min(100, Math.max(0, Number(promo.descuento))) : 0;
  const subtotal = seleccion.reduce((suma, s) => suma + Number(s.precio), 0);
  const total = subtotal * (1 - descuento / 100);
  const minutos = seleccion.reduce((suma, s) => suma + Number(s.duracion || 0), 0);

  const alternar = (id: string) => setElegidos((actual) => (actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id]));
  const quitar = (id: string) => { alternar(id); if (seleccion.length === 1) setVerSeleccion(false); };
  const limpiar = () => { setBusqueda(""); setTipo("Todos"); };

  const mensaje = [
    `Hola, Essence Spa. Quisiera una cita para ${unir(seleccion.map((s) => `${nombre(s.nombre).toLocaleLowerCase("es")} (${precio(s.precio)})`))}.`,
    promo ? `Me interesa la promoción «${nombre(promo.nombre)}» (${Number(promo.descuento)}% de descuento).` : "",
    dia.trim() ? `Prefiero: ${dia.trim()}.` : "",
    "¿Qué horas tienen libres?",
  ].filter(Boolean).join(" ").replace(/\u00a0/g, " ");
  const chat = (texto: string) => `${WHATSAPP_URL}?text=${encodeURIComponent(texto)}`;

  const enlaces = [["#servicios", "Servicios"], ...(promotions.length ? [["#promociones", "Promociones"]] : []), ["#lugar", "Cómo llegar"]];

  return (
    <div id="inicio" className="bg-papel">
      <section className="relative overflow-hidden bg-pared md:min-h-[min(760px,100dvh)]">
        <div className="absolute inset-y-0 right-0 hidden w-1/2 md:block"><Image src={sala} alt="Sillones crema de Essence Spa bajo la línea de luz de la pared" fill priority placeholder="blur" sizes="(max-width: 768px) 1px, 50vw" className="object-cover object-[0_58%]" /></div>
        <svg aria-hidden="true" viewBox="0 0 720 720" preserveAspectRatio="none" fill="none" className="absolute left-0 top-0 hidden h-full w-[51%] md:block">
          <path d={LUZ} stroke="#FFE9A8" strokeWidth="16" opacity=".55" vectorEffect="non-scaling-stroke" /><path d={LUZ} stroke="#FFF6DC" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        </svg>
        <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-3.5 md:px-12 md:py-6">
          <a href="#inicio" className="flex min-h-11 items-center"><Logo className="w-[148px] md:w-[196px]" /></a>
          <button type="button" className="btn-icono hover:bg-transparent md:hidden" aria-label={menu ? "Cerrar menú" : "Abrir menú"} aria-expanded={menu} aria-controls="menu-movil" onClick={() => setMenu(!menu)}>{menu ? <X size={22} strokeWidth={1.6} /> : <Menu size={22} strokeWidth={1.6} />}</button>
          <nav aria-label="Principal" className="hidden items-center gap-7 rounded-[14px] bg-papel/90 py-2 pl-6 pr-2 text-[15px] md:flex">
            {enlaces.map(([href, texto]) => <a key={href} href={href} className="flex min-h-11 items-center no-underline underline-offset-4 hover:underline">{texto}</a>)}
            <a href={WHATSAPP_URL} {...externo} className="btn border-tinta"><MessageCircle aria-hidden="true" size={18} strokeWidth={1.6} />Escribir por WhatsApp</a>
          </nav>
        </header>
        {menu && <nav id="menu-movil" aria-label="Menú" className="relative z-10 flex flex-col px-5 pb-3 text-[17px] md:hidden">{enlaces.map(([href, texto]) => <a key={href} href={href} onClick={() => setMenu(false)} className="flex min-h-12 items-center border-t border-[#A9A290] no-underline">{texto}</a>)}</nav>}
        <div className="relative z-10 flex flex-col items-start gap-4 px-5 pb-7 pt-4 md:w-1/2 md:gap-[22px] md:px-12 md:pb-[210px] md:pt-10">
          <h1 className="text-[44px] leading-[1.04] [text-wrap:balance] md:text-[clamp(44px,4.9vw,70px)] md:leading-none">Uñas, cejas y pestañas, con tiempo para ti</h1>
          <p className="max-w-[460px] text-[17px] leading-normal md:text-[19px]">Elige tus servicios, mira cuánto cuestan y coordina tu hora por WhatsApp.</p>
          <a href="#servicios" className="btn btn-pri btn-alto w-full px-[26px] md:w-auto">Ver servicios y precios</a>
        </div>
        <div className="relative h-[330px] md:hidden"><Image src={sala} alt="Sillones crema de Essence Spa bajo la línea de luz de la pared" fill priority placeholder="blur" sizes="(max-width: 768px) 100vw, 1px" className="object-cover object-[50%_62%]" /></div>
      </section>

      <main>
        <section id="servicios" className="mx-auto max-w-[1280px] scroll-mt-4 px-5 py-11 md:px-12 md:py-20">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <h2 className="text-[34px] leading-[1.05] md:text-5xl">Servicios y precios</h2>
            {services.length > 0 && <Campo etiqueta="Buscar servicio" oculta className="w-full md:w-80"><input type="search" placeholder="Buscar servicio" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></Campo>}
          </div>
          {tipos.length > 2 && <div role="group" aria-label="Tipo de servicio" className="-mx-5 mb-3 mt-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:mb-8 md:flex-wrap md:px-1">
            {tipos.map((t) => <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)} className="elegible min-h-11 flex-none whitespace-nowrap px-4 aria-pressed:border-tinta aria-pressed:bg-tinta">{t}</button>)}
          </div>}
          {lista.length > 0 ? (
            <div className="grid md:grid-cols-[repeat(auto-fill,minmax(270px,1fr))] md:gap-x-6 md:gap-y-10">
              {lista.map((s) => {
                const elegido = elegidos.includes(s.id);
                return (
                  <article key={s.id} className="flex min-w-0 gap-3.5 border-t border-borde py-3.5 md:flex-col md:border-0 md:p-0">
                    <button type="button" onClick={() => setDetalle(s)} aria-label={`Ver qué incluye ${nombre(s.nombre)}`} className="flex-none rounded-xl md:rounded-[14px]"><Foto servicio={s} className="h-28 w-24 rounded-xl md:h-[220px] md:w-full md:rounded-[14px]" /></button>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex items-baseline justify-between gap-3"><h3 className="min-w-0 text-base font-semibold leading-snug [overflow-wrap:anywhere] md:text-lg">{nombre(s.nombre)}</h3><span className="whitespace-nowrap text-[17px] font-semibold tabular-nums">{precio(s.precio)}</span></div>
                      {s.descripcion && <p className="line-clamp-2 text-sm leading-normal text-tinta-suave">{s.descripcion}</p>}
                      <div className="mt-auto flex items-center justify-between gap-2">
                        <span className="chico flex items-center gap-1.5">{s.duracion ? <><Clock3 aria-hidden="true" size={15} strokeWidth={1.6} />{duracion(s.duracion)}</> : null}</span>
                        <button type="button" aria-pressed={elegido} aria-label={`${elegido ? "Quitar" : "Elegir"} ${nombre(s.nombre)}`} onClick={() => alternar(s.id)} className="elegible min-h-11 px-4 aria-pressed:border-vino aria-pressed:bg-vino">{elegido ? "Quitar" : "Elegir"}</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="tarjeta">
              {services.length > 0
                ? <Mensaje titulo="No hay servicios con ese nombre" accion={<button type="button" className="btn btn-sec" onClick={limpiar}>Ver todos los servicios</button>}>Prueba con otra palabra o mira la lista completa.</Mensaje>
                : <Mensaje titulo={dataUnavailable ? "No pudimos cargar los servicios" : "Estamos actualizando la lista de servicios"} accion={<a href={WHATSAPP_URL} {...externo} className="btn btn-pri"><MessageCircle aria-hidden="true" size={18} strokeWidth={1.6} />Escribir por WhatsApp</a>}>Escríbenos por WhatsApp y te contamos precios y horas libres.</Mensaje>}
            </div>
          )}
        </section>

        {promotions.length > 0 && <section id="promociones" aria-label="Promociones" className="bg-vino text-white">
          <div className="mx-auto max-w-[1280px] px-5 md:px-12">
            {promotions.map((p, i) => (
              <article key={p.id} className={cn("flex flex-col items-center gap-5 py-9 text-center md:flex-row md:gap-12 md:py-14 md:text-left", i > 0 && "border-t border-white/25")}>
                <p className="flex-none font-titulo text-[80px] leading-[.85] md:text-[clamp(80px,9vw,128px)]">{Number(p.descuento)}&nbsp;%</p>
                <div className="flex flex-1 flex-col gap-2">
                  <h2 className="text-[28px] leading-[1.1] md:text-4xl">{nombre(p.nombre)}</h2>
                  <p className="text-base leading-normal">{[p.descripcion?.trim().replace(/\.?$/, "."), p.fecha_fin && `Vale hasta el ${fechaLarga(p.fecha_fin)}.`, "Confirmamos las condiciones por WhatsApp."].filter(Boolean).join(" ")}</p>
                </div>
                <button type="button" aria-pressed={promoId === p.id} onClick={() => setPromoId(promoId === p.id ? null : p.id)} className="btn min-h-12 bg-white text-vino">{promoId === p.id ? "Quitar promoción" : "Usar esta promoción"}</button>
              </article>
            ))}
          </div>
        </section>}

        <section id="lugar" className="mx-auto flex max-w-[1280px] flex-col gap-7 px-5 py-11 md:flex-row md:items-center md:gap-16 md:px-12 md:py-20">
          <div className="flex flex-1 flex-col items-start gap-[18px]">
            <h2 className="text-[34px] leading-[1.05] md:text-5xl">Ven a conocernos</h2>
            <p className="max-w-[44ch] text-[17px] leading-normal text-tinta-suave">Te esperamos con tu cita. En el mapa está la ruta desde donde estés y, si te pierdes, nos escribes.</p>
            <div className="flex flex-wrap gap-2.5"><a href={MAPS_URL} {...externo} className="btn btn-sec"><MapPin aria-hidden="true" size={18} strokeWidth={1.6} />Abrir en Google Maps</a></div>
          </div>
          <div className="grid flex-[1.6] grid-cols-[1.2fr_1fr] items-end gap-3">
            <Image src={entrada} alt="Entrada con el letrero de Essence Spa y el espejo ondulado" placeholder="blur" sizes="(max-width: 768px) 55vw, 33vw" className="h-[260px] w-full object-cover [border-radius:48%_52%_20px_20px/22%_30%_20px_20px] md:h-[440px]" />
            <Image src={cabina} alt="Cabina de cejas y pestañas" placeholder="blur" sizes="(max-width: 768px) 45vw, 28vw" className="h-[190px] w-full rounded-2xl object-cover md:h-80" />
          </div>
        </section>
      </main>
      <Pie promociones={promotions.length > 0} />

      {seleccion.length > 0 && <Burbuja cantidad={seleccion.length} total={total} onOpen={() => setVerSeleccion(true)} />}

      {detalle && <Panel titulo={nombre(detalle.nombre)} sub={[detalle.duracion && duracion(detalle.duracion), precio(detalle.precio)].filter(Boolean).join(", ")} onClose={() => setDetalle(null)} pie={<>
        <button type="button" className={cn("btn btn-alto w-full", elegidos.includes(detalle.id) ? "btn-dansec" : "btn-pri")} onClick={() => { alternar(detalle.id); setDetalle(null); }}>{elegidos.includes(detalle.id) ? "Quitar de mi selección" : "Elegir este servicio"}</button>
        <a href={chat(`Hola, Essence Spa. Quisiera saber más sobre ${nombre(detalle.nombre).toLocaleLowerCase("es")}.`)} {...externo} className="btn btn-sec w-full"><MessageCircle aria-hidden="true" size={18} strokeWidth={1.6} />Preguntar por WhatsApp</a>
      </>}>
        <Foto servicio={detalle} className="h-[300px] flex-none rounded-2xl md:h-[340px]" />
        <div className="flex flex-col gap-2"><h3 className="font-semibold">Qué incluye</h3><p className="whitespace-pre-line text-base leading-relaxed">{detalle.descripcion?.trim() || "Escríbenos por WhatsApp y te contamos todos los detalles."}</p></div>
      </Panel>}

      {verSeleccion && seleccion.length > 0 && <Panel titulo="Tu selección" sub="Revisa y envíala. Te respondemos con las horas libres" onClose={() => setVerSeleccion(false)} pie={<>
        <a href={chat(mensaje)} {...externo} className="btn btn-pri btn-alto w-full"><MessageCircle aria-hidden="true" size={18} strokeWidth={1.6} />Enviar por WhatsApp</a>
        <p className="chico text-center">Tu cita queda reservada cuando te confirmamos la hora.</p>
      </>}>
        <ul className="m-0 list-none p-0">
          {seleccion.map((s) => <li key={s.id} className="flex items-center gap-3 border-b border-borde py-3 text-base first:pt-0"><div className="min-w-0 flex-1"><p className="font-semibold">{nombre(s.nombre)}</p>{s.duracion ? <p className="chico">{duracion(s.duracion)}</p> : null}</div><span className="tabular-nums">{soles(s.precio)}</span><button type="button" className="btn-icono -mr-3 text-vino" aria-label={`Quitar ${nombre(s.nombre)}`} onClick={() => quitar(s.id)}><Trash2 size={18} strokeWidth={1.6} /></button></li>)}
        </ul>
        <dl className="grid grid-cols-[1fr_auto] gap-2.5 text-base tabular-nums [&>dd]:text-right">
          {minutos > 0 && <><dt className="text-tinta-suave">Tiempo aproximado</dt><dd>{duracion(minutos)}</dd></>}
          {promo && <><dt className="text-tinta-suave">{nombre(promo.nombre)}, {Number(promo.descuento)}&nbsp;%</dt><dd>−&nbsp;{soles(subtotal - total)}</dd></>}
          <dt className="font-semibold">Total estimado</dt><dd className="text-xl font-semibold">{soles(total)}</dd>
        </dl>
        <Campo etiqueta="¿Qué día prefieres? (opcional)"><input maxLength={120} value={dia} onChange={(e) => setDia(e.target.value)} placeholder="Por ejemplo, el jueves por la tarde" /></Campo>
        <div className="rounded-[14px] bg-oliva-suave p-4 text-sm leading-relaxed"><strong className="font-semibold">Así llegará tu mensaje</strong><p className="mt-1.5 [overflow-wrap:anywhere]">{mensaje}</p></div>
      </Panel>}
    </div>
  );
}
