"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Acceso from "@/components/layout/Acceso";
import { Aviso, Campo } from "@/components/ui/piezas";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ver, setVer] = useState(false);
  const [vencida, setVencida] = useState(false);
  useEffect(() => setVencida(new URLSearchParams(window.location.search).has("vencida")), []);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // End only this browser's previous session before switching accounts.
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) throw new Error("No se pudo cerrar la sesión anterior. Vuelve a intentarlo.");
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "El correo o la contraseña no coinciden");
        setLoading(false);
        return;
      }
      const { session, user } = result.data || {};
      const expectedEmail = email.trim().toLowerCase();
      if (!session?.access_token || !session?.refresh_token || !user?.id || user.email?.toLowerCase() !== expectedEmail) {
        throw new Error("No se pudo validar la cuenta. Inicia sesión nuevamente.");
      }
      const { data: saved, error: sessionError } = await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
      });
      if (sessionError || !saved.user || saved.user.id !== user.id || saved.user.email?.toLowerCase() !== expectedEmail) {
        await supabase.auth.signOut({ scope: "local" });
        throw new Error("No se pudo activar tu sesión. Vuelve a intentarlo.");
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No se pudo ingresar. Revisa el internet y vuelve a intentar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Acceso>
      <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
        <h1 className="titulo-1 text-center">Ingreso del equipo</h1>
        {vencida && !error && <Aviso tipo="ojo" titulo="Tu sesión venció">Vuelve a ingresar para seguir. Lo que ya guardaste no se pierde.</Aviso>}
        {error && <Aviso tipo="mal" titulo={error} />}
        <Campo etiqueta="Correo"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nombre@correo.com" autoComplete="email" required /></Campo>
        <Campo etiqueta="Contraseña"><input type={ver ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></Campo>
        <label className="flex min-h-11 items-center gap-2.5 text-[15px]"><input type="checkbox" checked={ver} onChange={(event) => setVer(event.target.checked)} className="h-5 w-5 accent-oliva" />Mostrar contraseña</label>
        <button type="submit" className="btn btn-pri btn-alto w-full" disabled={loading}>{loading ? "Ingresando…" : "Ingresar"}</button>
        <p className="chico text-center [text-wrap:balance]">¿Olvidaste tu contraseña? Pide a administración que te ponga una nueva.</p>
      </form>
    </Acceso>
  );
}
