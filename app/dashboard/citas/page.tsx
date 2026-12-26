"use client";

import Agenda from "@/components/calendar/Agenda";
import MiSemana from "@/components/calendar/MiSemana";
import { useSupabase } from "@/components/layout/SupabaseProvider";
import { esRecepcion } from "@/lib/roles";

export default function CitasPage() {
  const { user } = useSupabase();
  if (!user) return null;
  return esRecepcion(user.role) ? <Agenda /> : <MiSemana />;
}
