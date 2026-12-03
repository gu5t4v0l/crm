"use client";

import { useState } from "react";
import { formatCurrency, formatNumero } from "@/lib/format";
import type { Metricas } from "@/server/metricas";
import { IconeOrdenar } from "../icones";

type Linha = Metricas["etapas"][number];
type Coluna = "ordem" | "nome" | "quantidade" | "valor" | "alcance" | "diasMedios";

const COLUNAS: { id: Coluna; rotulo: string; numerica: boolean }[] = [
  { id: "nome", rotulo: "Etapa", numerica: false },
  { id: "quantidade", rotulo: "Negócios agora", numerica: true },
  { id: "valor", rotulo: "Valor agora", numerica: true },
  { id: "alcance", rotulo: "Chegaram", numerica: true },
  { id: "diasMedios", rotulo: "Dias médios", numerica: true },
];

const COR_TIPO: Record<Linha["tipo"], string> = {
  ABERTA: "var(--chart-aberto)",
  GANHO: "var(--chart-ganho)",
  PERDIDO: "var(--chart-perdido)",
};

/** Tabela "Por etapa" com ordenação por coluna (clique ou Enter no cabeçalho). */
export function TabelaEtapas({ etapas, onEscolher }: { etapas: Linha[]; onEscolher: (id: string) => void }) {
  const [ordem, setOrdem] = useState<{ coluna: Coluna; direcao: "asc" | "desc" }>({ coluna: "ordem", direcao: "asc" });

  const linhas = etapas.map((e, i) => ({ ...e, ordem: i }));
  linhas.sort((a, b) => {
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    let r: number;
    if (va === null) r = 1;
    else if (vb === null) r = -1;
    else r = typeof va === "string" ? va.localeCompare(vb as string, "pt-BR") : (va as number) - (vb as number);
    return ordem.direcao === "asc" ? r : -r;
  });

  function ordenarPor(coluna: Coluna, numerica: boolean) {
    setOrdem((atual) =>
      atual.coluna === coluna
        ? atual.direcao === (numerica ? "desc" : "asc")
          ? { coluna, direcao: numerica ? "asc" : "desc" }
          : { coluna: "ordem", direcao: "asc" }
        : { coluna, direcao: numerica ? "desc" : "asc" },
    );
  }

  return (
    <div className="relative -mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[560px] text-sm">
        <caption className="sr-only">Negócios por etapa. Clique no cabeçalho para ordenar.</caption>
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            {COLUNAS.map((c) => {
              const ativa = ordem.coluna === c.id;
              return (
                <th
                  key={c.id}
                  scope="col"
                  aria-sort={ativa ? (ordem.direcao === "asc" ? "ascending" : "descending") : "none"}
                  className={`py-2 font-medium ${c.numerica ? "text-right" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => ordenarPor(c.id, c.numerica)}
                    className={`inline-flex min-h-8 items-center gap-1 rounded px-1 transition-colors hover:text-foreground ${
                      ativa ? "font-semibold text-foreground" : ""
                    }`}
                  >
                    {c.rotulo}
                    <IconeOrdenar tamanho={12} className={ativa ? "text-brand-teal-ink" : "opacity-50"} />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {linhas.map((e) => (
            <tr key={e.id} className="border-t border-surface-border transition-colors hover:bg-surface-muted">
              <td className="py-2">
                <button
                  type="button"
                  onClick={() => onEscolher(e.id)}
                  className="inline-flex min-h-8 items-center gap-2 rounded px-1 font-medium hover:text-brand-teal-ink"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: COR_TIPO[e.tipo] }} aria-hidden="true" />
                  {e.nome}
                </button>
              </td>
              <td className="py-2 text-right tabular-nums">{e.quantidade}</td>
              <td className="py-2 text-right tabular-nums">{formatCurrency(e.valor)}</td>
              <td className="py-2 text-right tabular-nums">{e.alcance}</td>
              <td className="py-2 text-right tabular-nums">{e.diasMedios === null ? "—" : formatNumero(e.diasMedios)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
