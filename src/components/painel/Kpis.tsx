"use client";

import { useId } from "react";
import { IconeDesce, IconeSobe } from "../icones";
import { useContagem } from "./hooks";

export type Variacao =
  | { tipo: "percentual"; atual: number; anterior: number }
  | { tipo: "pontos"; atual: number | null; anterior: number | null };

/** Texto e direção da variação vs período anterior; null quando não dá para comparar. */
function lerVariacao(v: Variacao): { texto: string; direcao: "sobe" | "desce" | "igual" } | null {
  if (v.tipo === "pontos") {
    if (v.atual === null || v.anterior === null) return null;
    const dif = v.atual - v.anterior;
    if (Math.abs(dif) < 0.05) return { texto: "igual", direcao: "igual" };
    return {
      texto: `${dif > 0 ? "+" : "−"}${Math.abs(dif).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} p.p.`,
      direcao: dif > 0 ? "sobe" : "desce",
    };
  }
  if (v.anterior === 0) return v.atual === 0 ? { texto: "igual", direcao: "igual" } : null;
  const pct = ((v.atual - v.anterior) / v.anterior) * 100;
  if (Math.abs(pct) < 0.5) return { texto: "igual", direcao: "igual" };
  return {
    texto: `${pct > 0 ? "+" : "−"}${Math.abs(pct).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`,
    direcao: pct > 0 ? "sobe" : "desce",
  };
}

export function CartaoKpi({
  titulo,
  icone,
  valor,
  formatar,
  rodape,
  variacao,
  rotuloComparacao,
  serie,
  corSerie = "var(--chart-aberto)",
  destaque = false,
}: {
  titulo: string;
  icone: React.ReactNode;
  /** null = sem dado (mostra travessão). */
  valor: number | null;
  formatar: (v: number) => string;
  rodape?: React.ReactNode;
  variacao?: Variacao | null;
  rotuloComparacao?: string;
  serie?: number[];
  corSerie?: string;
  destaque?: boolean;
}) {
  const animado = useContagem(valor ?? 0);
  const v = variacao ? lerVariacao(variacao) : null;

  return (
    <article
      className={`card surgir flex min-w-0 flex-col gap-3 p-3 sm:p-4 transition-shadow hover:shadow-md ${
        destaque ? "border-brand-teal/40 bg-gradient-to-br from-brand-teal-soft to-surface" : ""
      }`}
    >
      <header className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal-ink">
          {icone}
        </span>
        <h3 className="min-w-0 truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</h3>
        {serie && serie.some((x) => x > 0) ? (
          <span className="ml-auto hidden min-[480px]:inline">
            <Sparkline valores={serie} cor={corSerie} />
          </span>
        ) : null}
      </header>

      <div>
        <p className="min-w-0 truncate text-xl font-semibold sm:text-2xl tracking-tight tabular-nums" title={valor === null ? undefined : formatar(valor)}>
          {/* Valor final para leitores de tela; a contagem é só visual. */}
          <span className="sr-only">{valor === null ? "sem dados" : formatar(valor)}</span>
          <span aria-hidden="true">{valor === null ? "—" : formatar(animado)}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {v ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-semibold ${
              v.direcao === "sobe"
                ? "bg-chart-ganho/10 text-success-text"
                : v.direcao === "desce"
                  ? "bg-chart-perdido/10 text-danger-text"
                  : "bg-surface-muted text-muted-foreground"
            }`}
            title={rotuloComparacao}
          >
            {v.direcao === "sobe" ? <IconeSobe tamanho={12} /> : v.direcao === "desce" ? <IconeDesce tamanho={12} /> : null}
            {v.texto}
            <span className="sr-only">{rotuloComparacao}</span>
          </span>
        ) : null}
        {rodape ? <span className="text-muted-foreground">{rodape}</span> : null}
      </div>
    </article>
  );
}

/** Mini-gráfico de linha em SVG puro (decorativo; o número ao lado é o dado). */
export function Sparkline({ valores, cor }: { valores: number[]; cor: string }) {
  const id = `spark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const L = 56;
  const A = 22;
  const max = Math.max(...valores, 1);
  const passo = valores.length > 1 ? L / (valores.length - 1) : L;
  const pontos = valores.map((v, i) => [i * passo, A - 2 - (v / max) * (A - 4)] as const);
  const linha = pontos.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${linha} L${L},${A} L0,${A} Z`;
  const [ux, uy] = pontos[pontos.length - 1];

  return (
    <svg width={L} height={A} viewBox={`0 0 ${L} ${A}`} aria-hidden="true" className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={cor} stopOpacity={0.25} />
          <stop offset="100%" stopColor={cor} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={linha} fill="none" stroke={cor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={ux} cy={uy} r={2.5} fill={cor} />
    </svg>
  );
}
