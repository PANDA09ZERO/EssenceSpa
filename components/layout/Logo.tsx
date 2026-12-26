/* eslint-disable @next/next/no-img-element */
export default function Logo({ claro = false, className = "w-[152px]" }: { claro?: boolean; className?: string }) {
  return <img src={`/marca/logo-${claro ? "claro" : "oliva"}.png`} alt="Essence Spa" width={1040} height={232} className={`block h-auto ${className}`} />;
}
