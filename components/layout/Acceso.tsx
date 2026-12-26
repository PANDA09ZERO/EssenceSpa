import Image from "next/image";
import type { ReactNode } from "react";
import espejo from "@/public/local/espejo.jpg";
import Logo from "./Logo";

/** Marco de ingreso: foto del local y contenido al costado (o debajo en celular). */
export default function Acceso({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-papel md:flex-row">
      <div className="relative h-[210px] flex-none overflow-hidden md:h-auto md:flex-[1_1_44%]">
        <Image src={espejo} alt="" fill priority placeholder="blur" sizes="(max-width: 768px) 100vw, 45vw" className="object-cover object-[50%_60%]" />
      </div>
      <div className="flex flex-1 flex-col px-5 pb-8 pt-7 md:flex-[1_1_56%] md:justify-center md:p-16">
        <div className="mx-auto flex w-full max-w-[400px] flex-col gap-7 md:gap-9">
          <Logo className="mx-auto w-[180px] md:w-[230px]" />
          {children}
        </div>
      </div>
    </main>
  );
}
