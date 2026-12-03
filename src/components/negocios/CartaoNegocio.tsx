"use client";

import { ORIGEM_LABEL } from "@/lib/empresas";
import { diasDesde, formatCurrency, formatDate, formatDia } from "@/lib/format";
import type { Etapa, Negocio } from "@/lib/negocios";
import { IconeCalendario, IconeCheck, IconeFechar, IconeRelogio } from "../icones";
import { MenuMover } from "./MenuMover";
import { DIAS_ALERTA, corAvatar, iniciais } from "./util";

export function Avatar({ nome, tamanho = 28 }: { nome: string; tamanho?: number }) {
  const cor = corAvatar(nome);
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-foreground"
      style={{
        width: tamanho,
        height: tamanho,
        background: `color-mix(in srgb, ${cor} 22%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${cor} 45%, transparent)`,
      }}
    >
      {iniciais(nome)}
    </span>
  );
}

export function ChipOrigem({ origem }: { origem: Negocio["origem"] }) {
  if (!origem) return null;
  return (
    <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      {ORIGEM_LABEL[origem]}
    </span>
  );
}

/**
 * Card do kanban. O título é o botão de abrir (Enter/Espaço nativos); o card inteiro também
 * abre com clique. Ações rápidas aparecem no hover/foco e ficam sempre visíveis em telas de toque.
 */
export function CartaoNegocio({
  negocio,
  etapa,
  etapas,
  arrastando,
  recemMovido,
  onAbrir,
  onMover,
  onArrastar,
  onSoltarArrasto,
}: {
  negocio: Negocio;
  etapa: Etapa;
  etapas: Etapa[];
  arrastando: boolean;
  recemMovido: boolean;
  onAbrir: () => void;
  onMover: (etapa: Etapa) => void;
  onArrastar: (e: React.DragEvent) => void;
  onSoltarArrasto: () => void;
}) {
  const fechada = etapa.tipo !== "ABERTA";
  const dias = diasDesde(negocio.etapaDesde);
  const parado = !fechada && dias >= DIAS_ALERTA;
  const contato = negocio.contatos?.[0]?.contato.nome;
  const empresa = negocio.empresa?.nome;
  const pessoa = contato ?? empresa ?? negocio.titulo;
  const ganho = etapas.find((e) => e.tipo === "GANHO");
  const perdido = etapas.find((e) => e.tipo === "PERDIDO");
  const atrasado =
    !fechada && negocio.previsaoFechamento && negocio.previsaoFechamento.slice(0, 10) < new Date().toISOString().slice(0, 10);

  return (
    <article
      data-negocio={negocio.id}
      draggable
      onDragStart={onArrastar}
      onDragEnd={onSoltarArrasto}
      onClick={onAbrir}
      className={`group relative cursor-pointer rounded-xl border bg-surface p-3 text-left shadow-sm transition-[border-color,box-shadow,opacity,transform] duration-150 hover:-translate-y-px hover:border-brand-teal/60 hover:shadow-md focus-within:border-brand-teal/60 ${
        parado ? "border-amber-500/50" : "border-surface-border"
      } ${arrastando ? "scale-[0.98] opacity-40" : ""} ${recemMovido ? "surgir ring-2 ring-brand-teal/50" : ""}`}
    >
      {parado ? <span className="absolute inset-y-3 left-0 w-0.5 rounded-full bg-amber-500" aria-hidden="true" /> : null}

      <div className="flex items-start gap-2.5">
        <Avatar nome={pessoa} />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAbrir();
            }}
            className="block w-full truncate text-left text-sm font-semibold leading-snug hover:text-brand-teal-ink"
          >
            {negocio.titulo}
          </button>
          {empresa && empresa !== negocio.titulo ? <p className="truncate text-xs text-muted-foreground">{empresa}</p> : null}
          {contato && contato !== empresa ? <p className="truncate text-xs text-muted-foreground">{contato}</p> : null}
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums">{formatCurrency(negocio.valor)}</span>
        <ChipOrigem origem={negocio.origem} />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        {fechada ? (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <IconeCalendario tamanho={12} />
            {etapa.tipo === "GANHO" ? "Ganho" : "Perdido"} em {formatDate(negocio.fechadoEm)}
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1 ${parado ? "font-semibold text-warning-text" : "text-muted-foreground"}`}
            title="Dias nesta etapa"
          >
            <IconeRelogio tamanho={12} />
            {dias === 0 ? "entrou hoje" : `${dias} dia${dias === 1 ? "" : "s"} na etapa`}
            {parado ? <span className="sr-only"> (parado)</span> : null}
          </span>
        )}
        {!fechada && negocio.previsaoFechamento ? (
          <span className={`inline-flex items-center gap-1 ${atrasado ? "font-semibold text-danger-text" : "text-muted-foreground"}`}>
            <IconeCalendario tamanho={12} />
            {atrasado ? "venceu " : "prev. "}
            {formatDia(negocio.previsaoFechamento).slice(0, 5)}
          </span>
        ) : null}
      </div>

      {/* Ações rápidas */}
      <div
        className="mt-2.5 flex items-center gap-1.5 border-t border-surface-border pt-2.5 opacity-100 transition-opacity duration-150 [@media(hover:hover)]:hidden [@media(hover:hover)]:group-hover:flex [@media(hover:hover)]:group-focus-within:flex"
        onClick={(e) => e.stopPropagation()}
      >
        {!fechada && ganho ? (
          <button
            type="button"
            onClick={() => onMover(ganho)}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-success-text transition-colors hover:bg-chart-ganho/10"
            aria-label={`Marcar ${negocio.titulo} como ganho`}
          >
            <IconeCheck tamanho={14} />
            Ganhar
          </button>
        ) : null}
        {!fechada && perdido ? (
          <button
            type="button"
            onClick={() => onMover(perdido)}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-danger-text transition-colors hover:bg-chart-perdido/10"
            aria-label={`Marcar ${negocio.titulo} como perdido`}
          >
            <IconeFechar tamanho={14} />
            Perder
          </button>
        ) : null}
        <span className="ml-auto">
          <MenuMover compacto etapas={etapas} etapaAtualId={negocio.etapaId} onMover={onMover} />
        </span>
      </div>
    </article>
  );
}
