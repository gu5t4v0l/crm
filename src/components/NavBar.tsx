"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { api } from "@/lib/basePath";
import { LogoLimaware } from "./Marca";
import {
  IconeAjustes,
  IconeEmpresa,
  IconeFechar,
  IconeImportar,
  IconeMenu,
  IconePainel,
  IconeQuadro,
  IconeSair,
  IconeUsuario,
} from "./icones";

const LINKS = [
  { href: "/", label: "Painel", Icone: IconePainel },
  { href: "/negocios", label: "Negócios", Icone: IconeQuadro },
  { href: "/empresas", label: "Empresas", Icone: IconeEmpresa },
  { href: "/importar", label: "Importar", Icone: IconeImportar },
  { href: "/configuracoes", label: "Configurações", Icone: IconeAjustes },
];

function estaAtivo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export default function NavBar({ email }: { email: string | null }) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!aberto) return;
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === "Escape") setAberto(false);
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  if (pathname === "/login") return null;

  const sair = (
    <form action={api("/api/auth/logout")} method="post">
      <button
        type="submit"
        className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
      >
        <IconeSair tamanho={16} />
        Sair
      </button>
    </form>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-surface-border bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brand-navy focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Pular para o conteúdo
      </a>
      <nav aria-label="Principal" className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="CRM Limaware — Painel">
          <LogoLimaware altura={22} />
          <span className="rounded-md bg-brand-teal-soft px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-foreground">
            CRM
          </span>
        </Link>

        <ul className="ml-2 hidden items-center gap-1 lg:flex">
          {LINKS.map(({ href, label, Icone }) => {
            const ativo = estaAtivo(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={ativo ? "page" : undefined}
                  className={`relative inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm transition-colors ${
                    ativo
                      ? "bg-brand-teal-soft font-semibold text-foreground"
                      : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                  }`}
                >
                  <Icone tamanho={16} className={ativo ? "text-brand-teal-ink" : undefined} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {email ? (
            <span
              className="inline-flex max-w-56 items-center gap-2 truncate rounded-full border border-surface-border px-3 py-1 text-xs text-muted-foreground"
              title={`Conectado como ${email}`}
            >
              <IconeUsuario tamanho={14} />
              <span className="truncate">{email}</span>
            </span>
          ) : null}
          {sair}
        </div>

        <button
          type="button"
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-lg border border-surface-border lg:hidden"
          aria-expanded={aberto}
          aria-controls={menuId}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          onClick={() => setAberto((v) => !v)}
        >
          {aberto ? <IconeFechar /> : <IconeMenu />}
        </button>
      </nav>

      {aberto ? (
        <div id={menuId} className="surgir border-t border-surface-border bg-surface px-4 pb-4 pt-2 lg:hidden">
          <ul className="flex flex-col gap-1">
            {LINKS.map(({ href, label, Icone }) => {
              const ativo = estaAtivo(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={ativo ? "page" : undefined}
                    onClick={() => setAberto(false)}
                    className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${
                      ativo
                        ? "bg-brand-teal-soft font-semibold text-foreground"
                        : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                    }`}
                  >
                    <Icone className={ativo ? "text-brand-teal-ink" : undefined} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-surface-border pt-3">
            {email ? (
              <span className="inline-flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                <IconeUsuario tamanho={14} />
                <span className="truncate">{email}</span>
              </span>
            ) : (
              <span />
            )}
            {sair}
          </div>
        </div>
      ) : null}
    </header>
  );
}
