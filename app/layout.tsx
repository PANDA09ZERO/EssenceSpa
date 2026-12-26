import type { Metadata, Viewport } from "next";
import { Belleza, Figtree } from "next/font/google";
import "./globals.css";
import { SupabaseProvider } from "@/components/layout/SupabaseProvider";

const titulo = Belleza({ weight: "400", subsets: ["latin"], variable: "--font-titulo", display: "swap" });
const texto = Figtree({ subsets: ["latin"], variable: "--font-texto", display: "swap" });

export const metadata: Metadata = {
  title: "Essence Spa",
  description: "Uñas, cejas y pestañas. Servicios, precios y reservas por WhatsApp.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F4F4EE",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE" className={`${titulo.variable} ${texto.variable}`}>
      <body className="font-texto antialiased">
        <SupabaseProvider>{children}</SupabaseProvider>
      </body>
    </html>
  );
}
