"use client";

import { useState } from "react";
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Metricas } from "@/server/metricas";
import { IconeCheck } from "../icones";
import { EstadoVazio } from "../ui";
import { moedaCurta, plural, porcentagem, rotuloPeriodoPonto, rotuloPonto } from "./formatos";
import { useMenosMovimento } from "./hooks";

const EIXO = { fontSize: 11, fill: "var(--muted-foreground)" };

const caixaDica =
  "rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-foreground shadow-lg";

// ─── Linha do tempo ──────────────────────────────────────────────────────────

const SERIES = [
  { chave: "criados", nome: "Criados", cor: "var(--chart-criado)", tracejado: undefined },
  { chave: "ganhos", nome: "Ganhos", cor: "var(--chart-ganho)", tracejado: undefined },
  { chave: "perdidos", nome: "Perdidos", cor: "var(--chart-perdido)", tracejado: "5 4" },
] as const;
type ChaveSerie = (typeof SERIES)[number]["chave"];

/**
 * Criados × ganhos × perdidos ao longo do período. A legenda é interativa (liga/desliga
 * cada série) e traz o total, então a identidade nunca depende só da cor; "Perdidos" ainda
 * é tracejada como codificação secundária.
 */
export function LinhaDoTempo({ serie }: { serie: Metricas["serie"] }) {
  const [ocultas, setOcultas] = useState<Set<ChaveSerie>>(new Set());
  const menosMovimento = useMenosMovimento();
  const dados = serie.pontos.map((p) => ({ ...p, rotulo: rotuloPonto(p.inicio, serie.granularidade) }));
  const totais = Object.fromEntries(
    SERIES.map((s) => [s.chave, serie.pontos.reduce((acc, p) => acc + p[s.chave], 0)]),
  ) as Record<ChaveSerie, number>;
  const vazio = !SERIES.some((s) => totais[s.chave] > 0);

  function alternar(chave: ChaveSerie) {
    setOcultas((atual) => {
      const nova = new Set(atual);
      if (nova.has(chave)) nova.delete(chave);
      else nova.add(chave);
      return nova;
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Séries do gráfico">
        {SERIES.map((s) => {
          const visivel = !ocultas.has(s.chave);
          return (
            <button
              key={s.chave}
              type="button"
              aria-pressed={visivel}
              onClick={() => alternar(s.chave)}
              className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-2.5 text-xs transition ${
                visivel ? "border-surface-border bg-surface" : "border-dashed border-surface-border opacity-55"
              }`}
              title={visivel ? `Ocultar ${s.nome.toLowerCase()}` : `Mostrar ${s.nome.toLowerCase()}`}
            >
              <svg width="18" height="8" aria-hidden="true">
                <line x1="1" x2="17" y1="4" y2="4" stroke={s.cor} strokeWidth="2.5" strokeDasharray={s.tracejado} strokeLinecap="round" />
              </svg>
              <span className="font-medium">{s.nome}</span>
              <span className="font-semibold tabular-nums">{totais[s.chave].toLocaleString("pt-BR")}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 h-64">
        {vazio ? (
          <EstadoVazio compacto titulo="Sem movimento neste período" descricao="Nenhum negócio criado, ganho ou perdido." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dados} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis dataKey="rotulo" tick={EIXO} tickLine={false} axisLine={{ stroke: "var(--surface-border)" }} minTickGap={16} />
              <YAxis allowDecimals={false} tick={EIXO} tickLine={false} axisLine={false} width={40} />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  const ponto = payload?.[0]?.payload as (typeof dados)[number] | undefined;
                  if (!active || !ponto) return null;
                  return (
                    <div className={caixaDica}>
                      <p className="font-semibold">{rotuloPeriodoPonto(ponto.inicio, ponto.fim, serie.granularidade)}</p>
                      <ul className="mt-1 flex flex-col gap-0.5">
                        {SERIES.filter((s) => !ocultas.has(s.chave)).map((s) => (
                          <li key={s.chave} className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ background: s.cor }} aria-hidden="true" />
                            <span className="text-muted-foreground">{s.nome}</span>
                            <span className="ml-auto pl-3 font-semibold tabular-nums">{ponto[s.chave]}</span>
                          </li>
                        ))}
                      </ul>
                      {ponto.valorGanho > 0 ? (
                        <p className="mt-1 border-t border-surface-border pt-1 text-muted-foreground">
                          Valor ganho: <strong className="text-foreground">{moedaCurta(ponto.valorGanho)}</strong>
                        </p>
                      ) : null}
                    </div>
                  );
                }}
              />
              {SERIES.map((s) => (
                <Line
                  key={s.chave}
                  type="monotone"
                  dataKey={s.chave}
                  name={s.nome}
                  hide={ocultas.has(s.chave)}
                  stroke={s.cor}
                  strokeWidth={2}
                  strokeDasharray={s.tracejado}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)" }}
                  isAnimationActive={!menosMovimento}
                  animationDuration={400}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

// ─── Rosca de origens ────────────────────────────────────────────────────────

/** Ordem categórica fixa; a partir da 6ª origem tudo vira "Outras". */
const CORES_ORIGEM = ["var(--serie-1)", "var(--serie-2)", "var(--serie-3)", "var(--serie-4)", "var(--serie-5)"];

export function RoscaOrigens({ origens }: { origens: Metricas["origens"] }) {
  const [destaque, setDestaque] = useState<number | null>(null);
  const menosMovimento = useMenosMovimento();
  const total = origens.reduce((acc, o) => acc + o.quantidade, 0);

  if (!total) {
    return <EstadoVazio compacto titulo="Sem negócios neste período" descricao="A origem aparece quando houver negócios criados." />;
  }

  const principais = origens.slice(0, CORES_ORIGEM.length);
  const resto = origens.slice(CORES_ORIGEM.length).reduce((acc, o) => acc + o.quantidade, 0);
  const fatias = [
    ...principais.map((o, i) => ({ ...o, cor: CORES_ORIGEM[i] })),
    ...(resto ? [{ nome: "Outras", quantidade: resto, cor: "var(--serie-outros)" }] : []),
  ];
  const ativa = destaque !== null ? fatias[destaque] : null;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={fatias}
              dataKey="quantidade"
              nameKey="nome"
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={fatias.length > 1 ? 2 : 0}
              stroke="var(--surface)"
              strokeWidth={2}
              isAnimationActive={!menosMovimento}
              animationDuration={400}
              onMouseEnter={(_, i) => setDestaque(i)}
              onMouseLeave={() => setDestaque(null)}
            >
              {fatias.map((f, i) => (
                <Cell key={f.nome} fill={f.cor} fillOpacity={destaque === null || destaque === i ? 1 : 0.35} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden="true">
          <span className="text-2xl font-semibold tabular-nums">{(ativa?.quantidade ?? total).toLocaleString("pt-BR")}</span>
          <span className="max-w-24 truncate text-[11px] text-muted-foreground">{ativa?.nome ?? "negócios"}</span>
        </div>
      </div>

      <ul className="flex w-full flex-col gap-1" aria-label="Negócios por origem">
        {fatias.map((f, i) => (
          <li key={f.nome}>
            <button
              type="button"
              onMouseEnter={() => setDestaque(i)}
              onMouseLeave={() => setDestaque(null)}
              onFocus={() => setDestaque(i)}
              onBlur={() => setDestaque(null)}
              className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                destaque === i ? "bg-surface-muted" : ""
              }`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: f.cor }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{f.nome}</span>
              <span className="font-semibold tabular-nums">{f.quantidade}</span>
              <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                {porcentagem((f.quantidade / total) * 100)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Motivos de perda ────────────────────────────────────────────────────────

/** Barras horizontais em HTML (rótulo e número sempre visíveis, sem depender de hover). */
export function MotivosPerda({ motivos }: { motivos: Metricas["motivosPerda"] }) {
  const total = motivos.reduce((acc, m) => acc + m.quantidade, 0);
  if (!total) {
    return (
      <EstadoVazio
        compacto
        icone={<IconeCheck />}
        titulo="Nenhuma perda no período"
        descricao="Quando um negócio for perdido, o motivo aparece aqui."
      />
    );
  }
  const max = motivos[0]?.quantidade ?? 1;
  return (
    <ul className="flex flex-col gap-3">
      {motivos.slice(0, 8).map((m) => (
        <li key={m.nome}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="min-w-0 truncate">{m.nome}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              <strong className="text-sm font-semibold text-foreground tabular-nums">{m.quantidade}</strong> ·{" "}
              {porcentagem((m.quantidade / total) * 100)}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-surface-muted" aria-hidden="true">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${(m.quantidade / max) * 100}%`, background: "var(--chart-perdido)" }}
            />
          </div>
        </li>
      ))}
      {motivos.length > 8 ? (
        <li className="text-xs text-muted-foreground">+ {plural(motivos.length - 8, "outro motivo", "outros motivos")}</li>
      ) : null}
    </ul>
  );
}
