"use client";

import { useRef, useState } from "react";
import { formatCurrency } from "@/lib/format";
import { corDaEtapa, type Etapa, type Negocio } from "@/lib/negocios";
import { IconeMais } from "../icones";
import { Esqueleto } from "../ui";
import { CartaoNegocio } from "./CartaoNegocio";
import { FECHADOS_DIAS, moedaCompacta, ponderado } from "./util";

type Alvo = { etapaId: string; antesDe: string | null };

const ROTULO_TIPO: Record<Etapa["tipo"], string> = {
  ABERTA: "",
  GANHO: `últimos ${FECHADOS_DIAS} dias`,
  PERDIDO: `últimos ${FECHADOS_DIAS} dias`,
};

/**
 * Kanban com arrastar e soltar (HTML5, sem dependência). Com ordenação diferente da manual,
 * soltar coloca o card no fim da etapa (a ordem exibida não é a do quadro).
 */
export function Quadro({
  etapas,
  colunas,
  ordemManual,
  carregando,
  etapaFoco,
  recemMovido,
  colunaRef,
  onAbrir,
  onMover,
  onNovo,
}: {
  etapas: Etapa[];
  colunas: Map<string, Negocio[]>;
  ordemManual: boolean;
  carregando: boolean;
  etapaFoco: string | null;
  recemMovido: string | null;
  colunaRef: (etapaId: string, el: HTMLElement | null) => void;
  onAbrir: (id: string) => void;
  onMover: (negocioId: string, etapa: Etapa, antesDe: string | null) => void;
  onNovo: (etapaId: string) => void;
}) {
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const listas = useRef(new Map<string, HTMLDivElement>());

  /** Card visível logo abaixo do ponteiro (o novo card entra antes dele); null = fim. */
  function antesDoPonteiro(etapaId: string, clientY: number): string | null {
    if (!ordemManual) return null;
    const cards = [...(listas.current.get(etapaId)?.querySelectorAll<HTMLElement>("[data-negocio]") ?? [])].filter(
      (el) => el.dataset.negocio !== arrastando,
    );
    const el = cards.find((c) => {
      const r = c.getBoundingClientRect();
      return clientY < r.top + r.height / 2;
    });
    return el?.dataset.negocio ?? null;
  }

  function soltar(etapa: Etapa, clientY: number) {
    const id = arrastando;
    const antesDe = antesDoPonteiro(etapa.id, clientY);
    setArrastando(null);
    setAlvo(null);
    if (id) onMover(id, etapa, antesDe);
  }

  return (
    <div
      className="relative -mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-4 sm:mx-0 sm:snap-none sm:px-0 [scrollbar-width:thin]"
      aria-label="Quadro de negócios por etapa"
      role="region"
    >
      {etapas.map((etapa) => {
        const lista = colunas.get(etapa.id) ?? [];
        const total = lista.reduce((acc, n) => acc + Number(n.valor), 0);
        const pond = lista.reduce((acc, n) => acc + ponderado(n, etapas), 0);
        const ehAlvo = alvo?.etapaId === etapa.id;
        const cor = corDaEtapa(etapa);
        const aberta = etapa.tipo === "ABERTA";

        return (
          <section
            key={etapa.id}
            ref={(el) => colunaRef(etapa.id, el)}
            aria-label={`Etapa ${etapa.nome}, ${lista.length} negócio${lista.length === 1 ? "" : "s"}`}
            onDragOver={(e) => {
              if (!arrastando) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              const antesDe = antesDoPonteiro(etapa.id, e.clientY);
              if (alvo?.etapaId !== etapa.id || alvo.antesDe !== antesDe) setAlvo({ etapaId: etapa.id, antesDe });
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setAlvo((a) => (a?.etapaId === etapa.id ? null : a));
            }}
            onDrop={(e) => {
              e.preventDefault();
              soltar(etapa, e.clientY);
            }}
            className={`relative flex w-[85vw] max-w-[19rem] shrink-0 snap-center flex-col rounded-2xl border bg-surface-muted/60 transition-[box-shadow,background-color,border-color] duration-150 sm:w-72 ${
              ehAlvo
                ? "border-brand-teal bg-brand-teal-soft/60 shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-teal)_25%,transparent)]"
                : etapa.id === etapaFoco
                  ? "border-brand-teal/60 shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand-teal)_18%,transparent)]"
                  : "border-surface-border"
            }`}
          >
            <header className="px-3 pb-2 pt-3">
              <div className="h-1 rounded-full" style={{ background: cor }} aria-hidden="true" />
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                  <span className="truncate">{etapa.nome}</span>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground ring-1 ring-surface-border">
                    {lista.length}
                  </span>
                </h2>
                {aberta && etapa.probabilidade !== null ? (
                  <span className="shrink-0 text-[11px] text-muted-foreground" title="Chance de fechar nesta etapa">
                    {etapa.probabilidade}%
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                <strong className="font-semibold text-foreground tabular-nums">{formatCurrency(total)}</strong>
                {aberta ? (
                  <span title="Valor ponderado pela chance da etapa"> · pond. {moedaCompacta(pond)}</span>
                ) : (
                  <span> · {ROTULO_TIPO[etapa.tipo]}</span>
                )}
              </p>
            </header>

            <div
              ref={(el) => {
                if (el) listas.current.set(etapa.id, el);
                else listas.current.delete(etapa.id);
              }}
              className="flex min-h-40 flex-1 flex-col gap-2 px-2 pb-2"
            >
              {carregando && !lista.length
                ? [0, 1].map((i) => (
                    <div key={i} className="rounded-xl border border-surface-border bg-surface p-3">
                      <div className="flex gap-2">
                        <Esqueleto className="h-7 w-7 rounded-full" />
                        <div className="flex-1">
                          <Esqueleto className="h-4 w-3/4" />
                          <Esqueleto className="mt-1.5 h-3 w-1/2" />
                        </div>
                      </div>
                      <Esqueleto className="mt-3 h-4 w-1/3" />
                    </div>
                  ))
                : null}

              {lista.map((negocio) => (
                <div key={negocio.id}>
                  {ehAlvo && alvo?.antesDe === negocio.id && arrastando !== negocio.id ? <Marcador /> : null}
                  <CartaoNegocio
                    negocio={negocio}
                    etapa={etapa}
                    etapas={etapas}
                    arrastando={arrastando === negocio.id}
                    recemMovido={recemMovido === negocio.id}
                    onAbrir={() => onAbrir(negocio.id)}
                    onMover={(destino) => onMover(negocio.id, destino, null)}
                    onArrastar={(e) => {
                      setArrastando(negocio.id);
                      e.dataTransfer.setData("text/plain", negocio.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onSoltarArrasto={() => {
                      setArrastando(null);
                      setAlvo(null);
                    }}
                  />
                </div>
              ))}
              {ehAlvo && alvo?.antesDe === null ? <Marcador /> : null}

              {!lista.length && !carregando ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-surface-border px-3 py-6 text-center text-xs text-muted-foreground">
                  {aberta ? "Nenhum negócio nesta etapa." : `Nenhum fechamento nos últimos ${FECHADOS_DIAS} dias.`}
                  <span className="mt-1 hidden [@media(hover:hover)]:inline">Arraste um card para cá.</span>
                </div>
              ) : null}
            </div>

            {aberta && !carregando ? (
              <footer className="px-2 pb-2">
                <button
                  type="button"
                  onClick={() => onNovo(etapa.id)}
                  className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
                >
                  <IconeMais tamanho={14} />
                  Novo negócio
                  <span className="sr-only"> em {etapa.nome}</span>
                </button>
              </footer>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function Marcador() {
  return <div className="my-0.5 h-1 rounded-full bg-brand-teal" aria-hidden="true" />;
}
