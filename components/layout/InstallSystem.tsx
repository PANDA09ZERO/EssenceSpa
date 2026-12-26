"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, RefreshCw, Smartphone, X } from "lucide-react";
import { Aviso } from "@/components/ui/piezas";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "dev";
const MOBILE_USER_AGENT = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
const INSTALLED_STORAGE_KEY = "essence-system-installed";
const DISMISSED_STORAGE_KEY = "essence-install-dismissed-until";
const DISMISS_DAYS = 14;
const PEDIR_INSTALAR = "essence-instalar";

function readDismissed() {
  try { return Number(window.localStorage.getItem(DISMISSED_STORAGE_KEY) || 0) > Date.now(); } catch { return false; }
}

function saveDismissed() {
  try { window.localStorage.setItem(DISMISSED_STORAGE_KEY, String(Date.now() + DISMISS_DAYS * 86_400_000)); } catch { /* almacenamiento no disponible */ }
}

function isMobileDevice() {
  return MOBILE_USER_AGENT.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches
    || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
}

function readInstalledFlag() {
  try { return window.localStorage.getItem(INSTALLED_STORAGE_KEY) === "1"; } catch { return false; }
}

function saveInstalledFlag() {
  try { window.localStorage.setItem(INSTALLED_STORAGE_KEY, "1"); } catch { /* almacenamiento no disponible */ }
}

function clearInstalledFlag() {
  try { window.localStorage.removeItem(INSTALLED_STORAGE_KEY); } catch { /* almacenamiento no disponible */ }
}

/** Botón fijo del menú: abre la instalación aunque el aviso se haya cerrado. No sale dentro de la app instalada. */
export function BotonInstalar({ className, size }: { className: string; size: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => setVisible(!isStandalone()), []);
  if (!visible) return null;
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(PEDIR_INSTALAR))}><Download aria-hidden="true" size={size} strokeWidth={1.6} /><span className="flex-1 text-left">Instalar como app</span></button>;
}

export default function InstallSystem() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [instructions, setInstructions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [pedida, setPedida] = useState(false);
  const tarjeta = useRef<HTMLElement>(null);
  const versionRef = useRef(APP_VERSION);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
    let active = true;
    let finishTimer: number | undefined;

    const syncDisplay = () => {
      const standaloneNow = isStandalone();
      // En iPhone no existe getInstalledRelatedApps: al abrir la app instalada
      // guardamos la marca para no volver a pedir la instalación desde Safari.
      if (standaloneNow) saveInstalledFlag();
      setInstalled(standaloneNow || readInstalledFlag());
    };
    const finish = () => {
      if (!active) return;
      setReady(true);
      if (finishTimer !== undefined) {
        window.clearTimeout(finishTimer);
        finishTimer = undefined;
      }
    };

    syncDisplay();
    setDismissed(readDismissed());
    setMobile(isMobileDevice());
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

    if (nav.getInstalledRelatedApps) {
      // Si la app ya está instalada, esperamos la detección antes de mostrar el aviso.
      finishTimer = window.setTimeout(finish, 800);
      try {
        void nav.getInstalledRelatedApps().then((apps) => {
          if (!active) return;
          if (apps.length > 0) { saveInstalledFlag(); setInstalled(true); }
          else if (!isStandalone()) { clearInstalledFlag(); setInstalled(false); }
        }).catch(() => {}).finally(finish);
      } catch {
        finish();
      }
    } else {
      finish();
    }

    const handlePrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const handleInstalled = () => { saveInstalledFlag(); setInstalled(true); setPrompt(null); setInstructions(false); };
    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    standalone.addEventListener("change", syncDisplay);

    // Advertise installation only while the authenticated dashboard is mounted.
    const manifest = document.createElement("link");
    manifest.rel = "manifest"; manifest.href = "/dashboard/manifest.webmanifest";
    const icon = document.createElement("link");
    icon.rel = "apple-touch-icon"; icon.href = "/system-icons/apple-touch-icon.png";
    const tags = [
      ["apple-mobile-web-app-capable", "yes"],
      ["apple-mobile-web-app-title", "Essence Gestión"],
      ["apple-mobile-web-app-status-bar-style", "default"],
      ["theme-color", "#F4F4EE"],
    ].map(([name, content]) => { const meta = document.createElement("meta"); meta.name = name; meta.content = content; return meta; });
    document.head.append(manifest, icon, ...tags);
    return () => {
      active = false;
      if (finishTimer !== undefined) window.clearTimeout(finishTimer);
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      standalone.removeEventListener("change", syncDisplay);
      manifest.remove(); icon.remove(); tags.forEach(tag => tag.remove());
    };
  }, []);

  const checkVersion = useCallback(async () => {
    try {
      const response = await fetch("/api/version", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json() as { version?: unknown };
      const version = typeof data.version === "string" ? data.version : "";
      if (version && version !== versionRef.current) setUpdateAvailable(true);
    } catch {
      // Sin conexión: se vuelve a comprobar al regresar a la app.
    }
  }, []);

  useEffect(() => {
    if (!ready || !mobile || !installed) return;
    let cancelled = false;
    const check = () => { if (!cancelled) void checkVersion(); };
    check();
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    const timer = window.setInterval(check, 10 * 60 * 1000);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.clearInterval(timer);
    };
  }, [checkVersion, installed, mobile, ready]);

  async function install() {
    if (!prompt) { setInstructions(true); return; }
    setBusy(true);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") { setInstalled(true); setPedida(false); }
    } catch { setInstructions(true); }
    finally { setPrompt(null); setBusy(false); }
  }

  useEffect(() => {
    const pedir = () => { setPedida(true); void install(); };
    window.addEventListener(PEDIR_INSTALAR, pedir);
    return () => window.removeEventListener(PEDIR_INSTALAR, pedir);
  });
  useEffect(() => { if (pedida) tarjeta.current?.scrollIntoView({ block: "center" }); }, [pedida]);

  // El aviso sale solo en teléfonos; en escritorio, cuando se pide desde el menú.
  if (!ready || (!mobile && !pedida)) return null;

  // Instalado y sin actualizaciones pendientes: no hay nada que avisar.
  if (installed && !updateAvailable && !pedida) return null;

  if (installed && !pedida) {
    return <section aria-label="Versión nueva" className="mb-5 flex flex-col gap-3">
      <Aviso titulo="Hay una versión nueva de Essence">Termina lo que estás haciendo y actualiza.</Aviso>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-sec self-start"><RefreshCw size={18} strokeWidth={1.6} />Actualizar</button>
    </section>;
  }

  if (dismissed && !pedida) return null;

  const pasos = !mobile
    ? ["Abre este panel en Chrome o Edge", "En la barra de direcciones, toca el ícono de instalar. Si no aparece, busca «Instalar» en el menú del navegador", "Abre Essence desde el ícono nuevo"]
    : ios
    ? ["Abre este panel en Safari", "Toca Compartir y elige «Agregar a inicio»", "Abre Essence desde el ícono nuevo"]
    : ["Abre este panel en Chrome", "En el menú, toca «Instalar aplicación» o «Agregar a pantalla de inicio»", "Abre Essence desde el ícono nuevo"];
  return <section ref={tarjeta} aria-label="Instalar como app" className="tarjeta mb-5 flex flex-col gap-3 p-4">
    <div className="flex items-start gap-3">
      <Smartphone aria-hidden="true" size={22} strokeWidth={1.6} className="mt-0.5 flex-none" />
      <div className="min-w-0 flex-1"><p className="font-semibold">{mobile ? "Pon Essence en tu pantalla de inicio" : "Instala Essence en esta computadora"}</p><p className="chico mt-0.5">Se abre como una aplicación, desde su propio ícono.</p></div>
      <button type="button" aria-label="Ahora no" className="btn-icono -mr-2 -mt-2" onClick={() => { saveDismissed(); setDismissed(true); setPedida(false); }}><X size={20} strokeWidth={1.6} /></button>
    </div>
    {instructions
      ? <ol className="m-0 list-decimal space-y-1.5 pl-5 text-[15px]">{pasos.map((paso) => <li key={paso}>{paso}</li>)}</ol>
      : <button type="button" disabled={busy} onClick={() => void install()} className="btn btn-sec">{busy ? "Abriendo…" : "Instalar"}</button>}
  </section>;
}
