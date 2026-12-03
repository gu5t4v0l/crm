"use client";

import { usePathname } from "next/navigation";

/** Rodapé discreto com a versão do app (escondido no login, que tem layout próprio). */
export default function Rodape({ versao }: { versao: string }) {
  const pathname = usePathname();
  if (pathname === "/login") return null;
  return (
    <footer className="border-t border-surface-border">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-muted-foreground sm:px-6">
        <span>CRM Limaware · v{versao}</span>
        <span>Feito pela Limaware</span>
      </div>
    </footer>
  );
}
