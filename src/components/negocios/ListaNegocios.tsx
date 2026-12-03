"use client";

import { useState } from "react";
import { diasDesde, formatCurrency, formatDate, formatDia } from "@/lib/format";
import { corDaEtapa, type Etapa, type Negocio } from "@/lib/negocios";
import { IconeOrdenar } from "../icones";
import { Esqueleto } from "../ui";
import { Avatar, ChipOrigem } from "./CartaoNegocio";
import { MenuMover } from "./MenuMover";
import { DIAS_ALERTA, ponderado } from "./util";

type Coluna = "titulo" | "etapa" | "valor" | "ponderado" | "dias" | "previsao";

const COLUNAS: { id: Coluna; rotulo: string; numerica: boolean; classe?: string }[] = [
  { id: "titulo", rotulo: "Negócio", numerica: false },
  { id: "etapa", rotulo: "Etapa", numerica: false },
  { id: "valor", rotulo: "Valor", numerica: true },
  { id: "ponderado", rotulo: "Ponderado", numerica: true, classe: "hidden md:table-cell" },
  { id: "dias", rotulo: "Na etapa", numerica: true },
  { id: "previsao", rotulo: "Previsão", numerica: false, classe: "hidden lg:table-cell" },
];

/** Visão em tabela ordenável: melhor para volume e para comparar valores. */
export function ListaNegocios({
  negocios,
  etapas,
  carregando,
  onAbrir,
  onMover,
}: {
  negocios: Negocio[];
  etapas: Etapa[];
  carregando: boolean;
  onAbrir: (id: string) => void;
  onMover: (negocioId: string, etapa: Etapa) => void;
}) {
  const [ordem, setOrdem] = useState<{ coluna: Coluna; desc: boolean } | null>(null);
  const etapaDe = (n: Negocio) => etapas.find((e) => e.id === n.etapaId);

  const valorDe = (n: Negocio, c: Coluna): string | number => {
    switch (c) {
      case "titulo":
        return n.titulo;
      case "etapa":
        return etapaDe(n)?.ordem ?? 0;
      case "valor":
        return Number(n.valor);
      case "ponderado":
        return ponderado(n, etapas);
      case "dias":
        return n.status === "ABERTO" ? diasDesde(n.etapaDesde) : -1;
      case "previsao":
        return n.previsaoFechamento ?? "9999";
    }
  };

  const linhas = ordem
    ? [...negocios].sort((a, b) => {
        const va = valorDe(a, ordem.coluna);
        const vb = valorDe(b, ordem.coluna);
        const r = typeof va === "string" ? va.localeCompare(vb as string, "pt-BR") : va - (vb as number);
        return ordem.desc ? -r : r;
      })
    : negocios;

  function ordenarPor(c: (typeof COLUNAS)[number]) {
    setOrdem((atual) => {
      if (atual?.coluna !== c.id) return { coluna: c.id, desc: c.numerica };
      if (atual.desc === c.numerica) return { coluna: c.id, desc: !c.numerica };
      return null;
    });
  }

  return (
    <div className="card mt-4 overflow-hidden">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">Negócios. Clique no cabeçalho para ordenar.</caption>
          <thead className="bg-surface-muted/60">
            <tr className="text-left text-xs text-muted-foreground">
              {COLUNAS.map((c) => {
                const ativa = ordem?.coluna === c.id;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={ativa ? (ordem!.desc ? "descending" : "ascending") : "none"}
                    className={`px-3 py-2 font-medium ${c.numerica ? "text-right" : ""} ${c.classe ?? ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => ordenarPor(c)}
                      className={`inline-flex min-h-8 items-center gap-1 rounded px-1 hover:text-foreground ${
                        ativa ? "font-semibold text-foreground" : ""
                      }`}
                    >
                      {c.rotulo}
                      <IconeOrdenar tamanho={12} className={ativa ? "text-brand-teal-ink" : "opacity-50"} />
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="px-3 py-2">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {carregando && !negocios.length
              ? Array.from({ length: 6 }, (_, i) => (
                  <tr key={i} className="border-t border-surface-border">
                    {Array.from({ length: 7 }, (_, j) => (
                      <td key={j} className="px-3 py-3">
                        <Esqueleto className={`h-4 ${j === 0 ? "w-40" : "w-16"}`} />
                      </td>
                    ))}
                  </tr>
                ))
              : null}
            {linhas.map((n) => {
              const etapa = etapaDe(n);
              const dias = diasDesde(n.etapaDesde);
              const aberto = n.status === "ABERTO";
              const parado = aberto && dias >= DIAS_ALERTA;
              const pessoa = n.contatos?.[0]?.contato.nome ?? n.empresa?.nome ?? n.titulo;
              return (
                <tr
                  key={n.id}
                  onClick={() => onAbrir(n.id)}
                  className="cursor-pointer border-t border-surface-border transition-colors hover:bg-surface-muted"
                >
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar nome={pessoa} />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAbrir(n.id);
                          }}
                          className="block max-w-64 truncate text-left font-medium hover:text-brand-teal-ink"
                        >
                          {n.titulo}
                        </button>
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="max-w-48 truncate">{n.empresa?.nome}</span>
                          <ChipOrigem origem={n.origem} />
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    {etapa ? (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
                        <span className="h-2 w-2 rounded-full" style={{ background: corDaEtapa(etapa) }} aria-hidden="true" />
                        {etapa.nome}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatCurrency(n.valor)}</td>
                  <td className="hidden px-3 py-2.5 text-right tabular-nums text-muted-foreground md:table-cell">
                    {aberto ? formatCurrency(ponderado(n, etapas)) : "—"}
                  </td>
                  <td className={`px-3 py-2.5 text-right text-xs tabular-nums ${parado ? "font-semibold text-warning-text" : "text-muted-foreground"}`}>
                    {aberto ? `${dias} d${parado ? " · parado" : ""}` : formatDate(n.fechadoEm)}
                  </td>
                  <td className="hidden px-3 py-2.5 text-xs text-muted-foreground lg:table-cell">{formatDia(n.previsaoFechamento)}</td>
                  <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <MenuMover compacto etapas={etapas} etapaAtualId={n.etapaId} onMover={(e) => onMover(n.id, e)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
