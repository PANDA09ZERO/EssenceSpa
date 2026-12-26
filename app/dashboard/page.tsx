"use client";

import Hoy from "@/components/calendar/Hoy";
import MiDia from "@/components/calendar/MiDia";
import { useSupabase } from "@/components/layout/SupabaseProvider";
import { esRecepcion } from "@/lib/roles";

export default function DashboardPage() {
  const { user } = useSupabase();
  if (!user) return null;
  return esRecepcion(user.role) ? <Hoy admin={user.role === "admin"} /> : <MiDia nombre={user.name} />;
}
