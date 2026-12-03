"use client";

import { useEffect, useId, useRef, useState } from "react";
import { corDaEtapa, type Etapa } from "@/lib/negocios";
import { IconeSeta } from "../icones";

/**
 * "Mover para…": alternativa ao arrastar (teclado, leitor de tela e toque).
 * Menu com setas ↑/↓, Esc fecha e devolve o foco ao botão.
 */
export function MenuMover({
  etapas,
  etapaAtualId,
  onMover,
  compacto = false,
}: {
  etapas: Etapa[];
  etapaAtualId: string;
  onMover: (etapa: Etapa) => void;
  compacto?: boolean;
}) {
  const [posicao, setPosicao] = useState<{ top: number; left: number } | null>(null);
  const aberto = posicao !== null;
  const setAberto = (v: boolean) => {
    if (!v) return setPosicao(null);
    // Posição fixa calculada a partir do botão: o menu não é cortado pela rolagem do quadro.
    const r = botao.current!.getBoundingClientRect();
    const altura = Math.min(etapas.length * 38 + 10, 320);
    const top = r.bottom + 4 + altura > window.innerHeight ? Math.max(8, r.top - 4 - altura) : r.bottom + 4;
    setPosicao({ top, left: Math.max(8, Math.min(window.innerWidth - 216, r.right - 208)) });
  };
  const botao = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const id = useId();

  useEffect(() => {
    if (!aberto) return;
    menu.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus({ preventScroll: true });
    function fora(e: MouseEvent) {
      if (!menu.current?.contains(e.target as Node) && !botao.current?.contains(e.target as Node)) setPosicao(null);
    }
    const fechar = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) setPosicao(null);
    };
    document.addEventListener("mousedown", fora);
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      document.removeEventListener("mousedown", fora);
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [aberto]);

  function teclas(e: React.KeyboardEvent) {
    const itens = [...(menu.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? [])];
    const i = itens.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setAberto(false);
      botao.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      itens[(i + 1) % itens.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      itens[(i - 1 + itens.length) % itens.length]?.focus();
    } else if (e.key === "Tab") {
      setAberto(false);
    }
  }

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <button
        ref={botao}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? id : undefined}
        onClick={() => setAberto(!aberto)}
        className={`inline-flex items-center gap-1 rounded-md border border-surface-border bg-surface text-xs font-medium transition-colors hover:border-brand-teal ${
          compacto ? "h-8 px-2" : "min-h-9 px-2.5"
        }`}
      >
        Mover
        <IconeSeta tamanho={12} className="rotate-90" />
      </button>
      {aberto ? (
        <ul
          ref={menu}
          id={id}
          role="menu"
          aria-label="Mover para a etapa"
          onKeyDown={teclas}
          style={{ top: posicao.top, left: posicao.left }}
          className="surgir fixed z-50 max-h-80 w-52 overflow-y-auto rounded-lg border border-surface-border bg-surface p-1 shadow-xl"
        >
          {etapas.map((etapa) => {
            const atual = etapa.id === etapaAtualId;
            return (
              <li key={etapa.id} role="none">
                <button
                  type="button"
                  role="menuitem"
                  disabled={atual}
                  onClick={() => {
                    setAberto(false);
                    onMover(etapa);
                  }}
                  className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm transition-colors hover:bg-surface-muted focus-visible:bg-surface-muted disabled:cursor-default disabled:opacity-50"
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: corDaEtapa(etapa) }} aria-hidden="true" />
                  <span className="flex-1 truncate">{etapa.nome}</span>
                  {atual ? <span className="text-[11px] text-muted-foreground">atual</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
