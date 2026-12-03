"use client";

import Link from "next/link";
import { diasDesde, formatCurrency } from "@/lib/format";
import type { Metricas, ResumoNegocio } from "@/server/metricas";
import { IconeQuadro, IconeSeta } from "../icones";
import { Drawer, EstadoVazio } from "../ui";
import { plural, porcentagem } from "./formatos";

type EtapaMetrica = Metricas["etapas"][number];

/**
 * Funil horizontal: largura proporcional a quantos negócios chegaram a cada etapa
 * (coorte do período), com a taxa de passagem entre etapas. Cada etapa é um botão que
 * abre a lista dos negócios que estão nela agora.
 */
export function Funil({
  etapas,
  rotuloCoorte,
  onEscolher,
}: {
  etapas: EtapaMetrica[];
  rotuloCoorte: string;
  onEscolher: (etapaId: string) => void;
}) {
  const visiveis = etapas.filter((e) => e.tipo !== "PERDIDO");
  const perdido = etapas.find((e) => e.tipo === "PERDIDO");
  const max = Math.max(...visiveis.map((e) => e.alcance), 0);

  if (!max) {
    return (
      <EstadoVazio
        compacto
        icone={<IconeQuadro />}
        titulo="Nenhum negócio entrou no funil neste período"
        descricao="Escolha um período maior ou cadastre um negócio no quadro."
      />
    );
  }

  return (
    <div>
      <p className="text-xs text-muted-foreground">{rotuloCoorte}</p>
      <ol className="mt-3 flex flex-col">
        {visiveis.map((etapa, i) => {
          const proxima = visiveis[i + 1];
          const largura = Math.max(4, (etapa.alcance / max) * 100);
          const passagem = proxima && etapa.alcance ? (proxima.alcance / etapa.alcance) * 100 : null;
          const ganho = etapa.tipo === "GANHO";
          return (
            <li key={etapa.id}>
              <button
                type="button"
                onClick={() => onEscolher(etapa.id)}
                className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface-muted"
                aria-label={`${etapa.nome}: ${plural(etapa.alcance, "negócio chegou", "negócios chegaram")}, ${plural(
                  etapa.quantidade,
                  "está",
                  "estão",
                )} nesta etapa agora. Ver negócios.`}
              >
                <span className="w-24 shrink-0 truncate text-sm font-medium sm:w-32">{etapa.nome}</span>
                <span className="flex h-8 min-w-0 flex-1 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-full rounded-md transition-[width,filter] duration-300 group-hover:brightness-110"
                    style={{
                      width: `calc(${largura}% - 2.5rem)`,
                      minWidth: "0.5rem",
                      background: ganho ? "var(--chart-ganho)" : "var(--chart-aberto)",
                      opacity: ganho ? 1 : 1 - i * (0.35 / Math.max(1, visiveis.length - 1)),
                    }}
                  />
                  <span className="text-sm font-semibold tabular-nums">{etapa.alcance.toLocaleString("pt-BR")}</span>
                </span>
                <span className="hidden w-28 shrink-0 text-right text-xs text-muted-foreground sm:block">
                  {etapa.quantidade} agora
                  <br />
                  {formatCurrency(etapa.valor)}
                </span>
                <IconeSeta tamanho={16} className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </button>
              {passagem !== null ? (
                <p className="ml-[6.5rem] py-0.5 text-[11px] text-muted-foreground sm:ml-[8.5rem]">
                  ↓ {porcentagem(passagem)} avançam
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
      {perdido ? (
        <button
          type="button"
          onClick={() => onEscolher(perdido.id)}
          className="mt-3 flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-surface-border px-3 py-2 text-left text-xs transition-colors hover:bg-surface-muted"
        >
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--chart-perdido)" }} aria-hidden="true" />
            <span>
              <strong className="font-semibold">{perdido.alcance}</strong> perdido{perdido.alcance === 1 ? "" : "s"} nesta
              coorte
            </span>
          </span>
          <span className="text-muted-foreground">Ver motivos e negócios</span>
        </button>
      ) : null}
    </div>
  );
}

/** Painel lateral com os negócios de uma etapa. */
export function EtapaDrawer({
  etapa,
  pipelineId,
  negocios,
  onAbrirNegocio,
  onFechar,
}: {
  etapa: EtapaMetrica;
  pipelineId: string;
  negocios: ResumoNegocio[];
  onAbrirNegocio: (id: string) => void;
  onFechar: () => void;
}) {
  const lista = negocios
    .filter((n) => n.etapaId === etapa.id)
    .sort((a, b) => b.valor - a.valor);
  const total = lista.reduce((acc, n) => acc + n.valor, 0);
  const aberta = etapa.tipo === "ABERTA";

  return (
    <Drawer onFechar={onFechar}>
      <div className="flex items-start justify-between gap-3" style={{ animation: "deslizar 200ms ease-out" }}>
        <div>
          <p className="label">Etapa</p>
          <h2 className="text-lg font-semibold">{etapa.nome}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {plural(lista.length, "negócio", "negócios")} · {formatCurrency(total)}
            {!aberta ? " · fechados no período" : ""}
          </p>
        </div>
        <button type="button" onClick={onFechar} className="btn-ghost min-h-10" aria-label="Fechar painel">
          Fechar
        </button>
      </div>

      <Link
        href={`/negocios?pipeline=${pipelineId}&etapa=${etapa.id}`}
        className="btn-ghost mt-4 inline-flex min-h-10 items-center justify-center gap-2"
      >
        <IconeQuadro tamanho={16} />
        Ver esta etapa no quadro
      </Link>

      <ul className="mt-4 flex flex-col gap-2">
        {lista.map((n) => {
          const dias = diasDesde(n.etapaDesde);
          return (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => onAbrirNegocio(n.id)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-surface-border bg-surface-muted p-3 text-left transition-colors hover:border-brand-teal"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{n.titulo}</span>
                  {n.empresa !== n.titulo ? (
                    <span className="block truncate text-xs text-muted-foreground">{n.empresa}</span>
                  ) : null}
                </span>
                <span className="shrink-0 text-right text-xs">
                  <span className="block font-semibold">{formatCurrency(n.valor)}</span>
                  {aberta ? (
                    <span className={dias >= 14 ? "font-semibold text-warning-text" : "text-muted-foreground"}>
                      {dias === 0 ? "entrou hoje" : `há ${dias} dia${dias === 1 ? "" : "s"}`}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {!lista.length ? (
        <EstadoVazio
          compacto
          titulo="Nenhum negócio nesta etapa"
          descricao={aberta ? "Quando um negócio chegar aqui, ele aparece nesta lista." : "Nenhum fechamento no período escolhido."}
        />
      ) : null}
    </Drawer>
  );
}
