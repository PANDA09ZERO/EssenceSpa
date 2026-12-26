import type { Metadata } from "next";
import DashboardAccess from "@/components/layout/DashboardAccess";
import Shell from "@/components/layout/Shell";

export const metadata: Metadata = { title: "Essence Spa, panel", robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardAccess><Shell>{children}</Shell></DashboardAccess>;
}
