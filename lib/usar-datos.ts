"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { LIMA_TIME_ZONE, limaTodayKey } from "@/lib/lima-time";

/** Llama a la API y devuelve el JSON, o lanza el mensaje de error que ve la persona. */
export async function pedir<T = any>(url: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(url, { method, cache: "no-store", ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  } catch {
    throw new Error(method === "GET" ? "No hay conexión a internet." : "No se guardó porque no hay conexión. Lo que escribiste sigue aquí.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || "Algo falló en el sistema. Vuelve a intentar.");
  return result;
}

/** Carga una ruta y la vuelve a pedir con `recargar`. Con url null no pide nada. */
export function useDatos<T>(url: string | null) {
  const [state, setState] = useState<{ url: string | null; datos: T | null; error: string }>({ url: null, datos: null, error: "" });
  const turno = useRef(0);
  const recargar = useCallback(async () => {
    if (!url) return;
    const actual = ++turno.current;
    try {
      const datos = await pedir<T>(url);
      if (actual === turno.current) setState({ url, datos, error: "" });
    } catch (error) {
      if (actual === turno.current) setState((previo) => ({ url, datos: previo.url === url ? previo.datos : null, error: (error as Error).message }));
    }
  }, [url]);
  useEffect(() => {
    void recargar();
    return () => { turno.current += 1; };
  }, [recargar]);
  const vigente = state.url === url;
  return { datos: vigente ? state.datos : null, error: vigente ? state.error : "", cargando: Boolean(url) && !vigente, recargar };
}

/** Guarda sin repetir: bloquea mientras envía y conserva el error. */
export function useGuardar() {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const enCurso = useRef(false);
  const guardar = async (tarea: () => Promise<void>) => {
    if (enCurso.current) return;
    enCurso.current = true; setOcupado(true); setError("");
    try { await tarea(); } catch (fallo) { setError(fallo instanceof Error ? fallo.message : "No se pudo guardar"); } finally { enCurso.current = false; setOcupado(false); }
  };
  return { ocupado, error, setError, guardar };
}

/** Fecha y minuto actuales en Lima. Avanza solo y, al volver a la pestaña, llama a `alVolver`. */
export function useAhora(alVolver?: () => void) {
  const [ahora, setAhora] = useState(limaAhora);
  const volver = useRef(alVolver);
  volver.current = alVolver;
  useEffect(() => {
    const timer = window.setInterval(() => setAhora(limaAhora()), 30_000);
    const onVisible = () => { if (document.visibilityState === "visible") { setAhora(limaAhora()); volver.current?.(); } };
    document.addEventListener("visibilitychange", onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  return ahora;
}
function limaAhora() {
  const hora = new Intl.DateTimeFormat("en-GB", { timeZone: LIMA_TIME_ZONE, hour: "2-digit", minute: "2-digit" }).format(new Date());
  return { hoy: limaTodayKey(), minuto: Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5)) };
}
