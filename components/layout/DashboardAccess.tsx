"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Ola } from "@/components/ui/piezas";
import { NOMBRE_ROL } from "@/lib/roles";
import Acceso from "./Acceso";
import { useSupabase } from "./SupabaseProvider";

export default function DashboardAccess({ children }: { children: React.ReactNode }) {
  const { user, loading, roleLoading, roleError, reloadRole, signOut, supabase } = useSupabase();
  const router = useRouter();
  const [verifiedId, setVerifiedId] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    // Sin sesión, SupabaseProvider lleva al ingreso o a la página pública.
    if (loading || !userId) return;
    let active = true;
    setError(false);
    const timeout = window.setTimeout(() => { if (active) setError(true); }, 12000);
    supabase.auth.getUser().then(({ data, error: authError }) => {
      if (!active) return;
      if (authError?.name === "AuthRetryableFetchError") { setError(true); return; }
      if (authError || !data.user || data.user.id !== userId) {
        setVerifiedId(null);
        router.replace("/login?vencida=1");
      } else { setError(false); setVerifiedId(data.user.id); }
    }).catch(() => { if (active) setError(true); }).finally(() => window.clearTimeout(timeout));
    return () => { active = false; window.clearTimeout(timeout); };
  }, [loading, userId, supabase, router, attempt]);

  const conRol = Boolean(user && NOMBRE_ROL[user.role]);
  if (user && verifiedId === user.id && conRol) return <>{children}</>;

  if (error || (user && roleError && !conRol)) return <Acceso>
    <div role="alert" className="flex flex-col items-center gap-4 text-center [text-wrap:balance]">
      <h1 className="titulo-1">No hay conexión</h1>
      <p className="texto !text-base">No pudimos comprobar tu sesión. Revisa el wifi o los datos del equipo y vuelve a intentar.</p>
      <button type="button" onClick={() => { setAttempt((value) => value + 1); reloadRole(); }} className="btn btn-pri btn-alto w-full"><RefreshCw size={18} strokeWidth={1.6} />Volver a intentar</button>
    </div>
  </Acceso>;

  if (user && verifiedId === user.id && !roleLoading) return <Acceso>
    <div role="alert" className="flex flex-col items-center gap-4 text-center [text-wrap:balance]">
      <h1 className="titulo-1">Esta cuenta no es del equipo</h1>
      <p className="texto !text-base">Pide a administración que te agregue, o ingresa con otra cuenta.</p>
      <button type="button" onClick={() => void signOut()} className="btn btn-pri btn-alto w-full">Cerrar sesión</button>
    </div>
  </Acceso>;

  return <Acceso>
    <div role="status" className="flex flex-col gap-5 text-center"><h1 className="titulo-1">Abriendo tu panel</h1><Ola alto={28} /><p className="texto">Estamos comprobando tu sesión.</p></div>
  </Acceso>;
}
