"use client";

import { useEffect } from "react";
import { IconeCaixa } from "./icones";

function useEsc(onFechar: () => void) {
  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === "Escape") onFechar();
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [onFechar]);
}

/** Modal centralizado. Clicar fora ou Esc fecha. */
export function Modal({
  titulo,
  onFechar,
  children,
  largura = "max-w-lg",
}: {
  titulo: string;
  onFechar: () => void;
  children: React.ReactNode;
  largura?: string;
}) {
  useEsc(onFechar);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onFechar}>
      <div
        role="dialog"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
        className={`card max-h-[90vh] w-full ${largura} overflow-y-auto p-5`}
      >
        <h2 className="text-lg font-semibold">{titulo}</h2>
        {children}
      </div>
    </div>
  );
}

/** Painel lateral à direita. */
export function Drawer({ onFechar, children }: { onFechar: () => void; children: React.ReactNode }) {
  useEsc(onFechar);
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50" onClick={onFechar}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-surface-border bg-surface p-5"
      >
        {children}
      </aside>
    </div>
  );
}

export function Erro({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p className="mt-3 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-500">
      {children}
    </p>
  );
}

export function Info({ titulo, valor }: { titulo: string; valor: React.ReactNode }) {
  return (
    <div>
      <dt className="label">{titulo}</dt>
      <dd className="break-words">{valor}</dd>
    </div>
  );
}

export function Secao({ titulo, acao, children }: { titulo: string; acao?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide opacity-70">{titulo}</h3>
        {acao}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function Vazio({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-surface-border p-3 text-center text-xs text-muted-foreground">
      <IconeCaixa tamanho={14} />
      {children}
    </p>
  );
}

/** Bloco de carregamento (skeleton) no lugar de "Carregando…". */
export function Esqueleto({ className = "h-4 w-full" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton ${className}`} />;
}

/** Linhas de skeleton com texto acessível para leitores de tela. */
export function CarregandoLinhas({ linhas = 3, rotulo = "Carregando" }: { linhas?: number; rotulo?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2">
      <span className="sr-only">{rotulo}…</span>
      {Array.from({ length: linhas }, (_, i) => (
        <Esqueleto key={i} className={`h-4 ${i % 3 === 2 ? "w-2/3" : i % 2 ? "w-5/6" : "w-full"}`} />
      ))}
    </div>
  );
}

/** Estado vazio amigável: ícone, título, explicação e (opcional) uma ação. */
export function EstadoVazio({
  icone,
  titulo,
  descricao,
  acao,
  compacto = false,
}: {
  icone?: React.ReactNode;
  titulo: string;
  descricao?: React.ReactNode;
  acao?: React.ReactNode;
  compacto?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compacto ? "gap-1 py-6" : "gap-2 py-10"}`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-teal-soft text-brand-teal-ink">
        {icone ?? <IconeCaixa />}
      </span>
      <p className="mt-1 text-sm font-semibold">{titulo}</p>
      {descricao ? <p className="max-w-xs text-xs text-muted-foreground">{descricao}</p> : null}
      {acao ? <div className="mt-2">{acao}</div> : null}
    </div>
  );
}

/** Pílula de status/etapa com a cor da etapa (ou neutra). */
export function Pilula({ cor, children }: { cor?: string | null; children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-surface-border px-2 py-0.5 text-xs font-medium"
    >
      {cor ? <span className="inline-block h-2 w-2 rounded-full" style={{ background: cor }} /> : null}
      {children}
    </span>
  );
}
