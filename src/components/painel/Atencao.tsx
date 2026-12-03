"use client";

import { useState } from "react";
import { diasDesde, formatCurrency, formatDia } from "@/lib/format";
import type { Metricas } from "@/server/metricas";
import { IconeAlerta, IconeCalendario, IconeCheck, IconeRelogio } from "../icones";
import { EstadoVazio } from "../ui";

type Atencao = Metricas["atencao"];
type Aba = "parados" | "atrasados" | "proximos";

const ABAS: { id: Aba; rotulo: string; Icone: typeof IconeAlerta; vazio: string }[] = [
  { id: "atrasados", rotulo: "Previsão vencida", Icone: IconeAlerta, vazio: "Nenhum negócio aberto com previsão de fechamento vencida." },
  { id: "parados", rotulo: "Parados 14+ dias", Icone: IconeRelogio, vazio: "Nenhum negócio parado há 14 dias ou mais na mesma etapa." },
  { id: "proximos", rotulo: "Fecham em 7 dias", Icone: IconeCalendario, vazio: "Nenhum negócio com previsão de fechamento nos próximos 7 dias." },
];

/**
 * "Precisa de atenção": abas com contagem; cada item abre o negócio direto no painel lateral.
 * Começa na primeira aba que tem itens.
 */
export function PrecisaDeAtencao({ atencao, onAbrirNegocio }: { atencao: Atencao; onAbrirNegocio: (id: string) => void }) {
  const primeira = ABAS.find((a) => atencao[a.id].total > 0)?.id ?? "atrasados";
  const [escolhida, setEscolhida] = useState<Aba | null>(null);
  const aba = escolhida ?? primeira;
  const dados = atencao[aba];
  const info = ABAS.find((a) => a.id === aba)!;
  const totalGeral = ABAS.reduce((acc, a) => acc + atencao[a.id].total, 0);

  if (!totalGeral) {
    return (
      <EstadoVazio
        icone={<IconeCheck />}
        titulo="Tudo em dia por aqui"
        descricao="Nenhum negócio parado, atrasado ou com fechamento nos próximos 7 dias. Bom trabalho!"
      />
    );
  }

  return (
    <div>
      <div role="tablist" aria-label="Tipo de pendência" className="flex gap-1 overflow-x-auto">
        {ABAS.map(({ id, rotulo, Icone }) => {
          const ativa = id === aba;
          const total = atencao[id].total;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`aba-${id}`}
              aria-selected={ativa}
              aria-controls="atencao-lista"
              onClick={() => setEscolhida(id)}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                ativa ? "bg-brand-teal-soft text-foreground" : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              <Icone tamanho={14} />
              {rotulo}
              <span
                className={`rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                  total ? "bg-foreground text-background" : "bg-surface-muted"
                }`}
              >
                {total}
              </span>
            </button>
          );
        })}
      </div>

      <div id="atencao-lista" role="tabpanel" aria-labelledby={`aba-${aba}`} className="mt-3">
        {dados.itens.length ? (
          <ul className="flex flex-col divide-y divide-surface-border">
            {dados.itens.map((n) => {
              const dias = diasDesde(n.etapaDesde);
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => onAbrirNegocio(n.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-surface-muted"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        aba === "proximos" ? "bg-brand-teal-soft text-brand-teal-ink" : "bg-amber-500/15 text-warning-text"
                      }`}
                    >
                      <info.Icone tamanho={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{n.titulo}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {n.empresa !== n.titulo ? `${n.empresa} · ` : ""}
                        {n.etapa}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs">
                      <span className="block font-semibold">{formatCurrency(n.valor)}</span>
                      <span className={aba === "proximos" ? "text-muted-foreground" : "font-medium text-warning-text"}>
                        {aba === "parados"
                          ? `${dias} dias parado`
                          : aba === "atrasados"
                            ? `previa ${formatDia(n.previsaoFechamento)}`
                            : `até ${formatDia(n.previsaoFechamento)}`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EstadoVazio compacto icone={<IconeCheck />} titulo="Nada aqui" descricao={info.vazio} />
        )}
        {dados.total > dados.itens.length ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Mostrando {dados.itens.length} de {dados.total}. Veja todos em Negócios.
          </p>
        ) : null}
      </div>
    </div>
  );
}
