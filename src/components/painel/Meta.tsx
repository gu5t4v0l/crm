"use client";

import { FormEvent, useId, useState } from "react";
import { formatCurrency } from "@/lib/format";
import { IconeAlvo, IconeLapis } from "../icones";
import { EstadoVazio } from "../ui";
import { useArmazenado, useNoCliente } from "./hooks";
import { porcentagem } from "./formatos";

/**
 * Meta mensal de valor ganho. Guardada só neste navegador (localStorage, por pipeline):
 * persistir no banco exigiria migration, que ficou fora deste trabalho.
 */
export function MetaMensal({ pipelineId, ganhoValor, ganhoQuantidade }: { pipelineId: string; ganhoValor: number; ganhoQuantidade: number }) {
  const [salva, gravar] = useArmazenado(`crm:meta-mensal:${pipelineId}`);
  const meta = salva ? Number(salva) : null;
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const campoId = useId();
  const erroId = useId();

  // Ritmo esperado: fração do mês já percorrida (dia de hoje / dias do mês), só no cliente.
  const ritmo = useNoCliente(() => {
    const hoje = new Date();
    const diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    return hoje.getDate() / diasNoMes;
  }, 0);
  const mes = useNoCliente(() => new Date().toLocaleDateString("pt-BR", { month: "long" }), "");

  function abrirEdicao() {
    setRascunho(meta ? String(meta).replace(".", ",") : "");
    setErro(null);
    setEditando(true);
  }

  function salvar(e: FormEvent) {
    e.preventDefault();
    const numero = Number(rascunho.replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, ""));
    if (!rascunho.trim()) {
      gravar(null);
      setEditando(false);
      return;
    }
    if (!Number.isFinite(numero) || numero <= 0) {
      setErro("Informe um valor maior que zero, por exemplo 25.000.");
      return;
    }
    gravar(String(Math.round(numero * 100) / 100));
    setEditando(false);
  }

  if (editando) {
    return (
      <form onSubmit={salvar} className="flex flex-col gap-3">
        <label htmlFor={campoId} className="label">
          Meta de valor ganho em {mes || "este mês"}
        </label>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">R$</span>
          <input
            id={campoId}
            className="input"
            inputMode="decimal"
            autoFocus
            placeholder="25.000"
            value={rascunho}
            onChange={(e) => setRascunho(e.target.value)}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? erroId : undefined}
          />
        </div>
        {erro ? (
          <p id={erroId} className="text-xs text-danger-text">
            {erro}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Fica salva neste navegador. Deixe vazio para remover.</p>
        )}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary min-h-10">
            Salvar meta
          </button>
          <button type="button" className="btn-ghost min-h-10" onClick={() => setEditando(false)}>
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  if (!meta) {
    return (
      <EstadoVazio
        compacto
        icone={<IconeAlvo />}
        titulo="Defina uma meta para o mês"
        descricao={`Você já ganhou ${formatCurrency(ganhoValor)} este mês. Uma meta ajuda a acompanhar o ritmo.`}
        acao={
          <button type="button" className="btn-primary min-h-10" onClick={abrirEdicao}>
            Definir meta
          </button>
        }
      />
    );
  }

  const progresso = ganhoValor / meta;
  const atingida = progresso >= 1;
  const adiantado = progresso >= ritmo;
  const raio = 52;
  const circ = 2 * Math.PI * raio;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" role="img" aria-label={`${porcentagem(Math.min(progresso, 9.99) * 100)} da meta`}>
          <circle cx="60" cy="60" r={raio} fill="none" stroke="var(--surface-muted)" strokeWidth="12" />
          <circle
            cx="60"
            cy="60"
            r={raio}
            fill="none"
            stroke={atingida ? "var(--chart-ganho)" : "var(--chart-aberto)"}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - Math.min(1, progresso))}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
          {/* Marcador do ritmo esperado para hoje. */}
          {ritmo > 0 && ritmo < 1 ? (
            <line
              x1="60"
              y1="2"
              x2="60"
              y2="20"
              stroke="var(--foreground)"
              strokeWidth="2"
              transform={`rotate(${ritmo * 360} 60 60)`}
            />
          ) : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
          <span className="text-2xl font-semibold tabular-nums">{porcentagem(Math.min(progresso, 9.99) * 100)}</span>
          <span className="text-[11px] text-muted-foreground">da meta</span>
        </div>
      </div>

      <div className="min-w-0 flex-1 text-sm">
        <p>
          <strong className="font-semibold">{formatCurrency(ganhoValor)}</strong>{" "}
          <span className="text-muted-foreground">de {formatCurrency(meta)}</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {ganhoQuantidade} negócio{ganhoQuantidade === 1 ? "" : "s"} ganho{ganhoQuantidade === 1 ? "" : "s"} em {mes || "este mês"}
        </p>
        <p className={`mt-2 text-xs font-medium ${atingida || adiantado ? "text-success-text" : "text-warning-text"}`}>
          {atingida
            ? "Meta batida! Tudo o que vier agora é extra."
            : adiantado
              ? `Acima do ritmo: o esperado para hoje era ${porcentagem(ritmo * 100)}.`
              : `Faltam ${formatCurrency(meta - ganhoValor)}. O ritmo esperado para hoje é ${porcentagem(ritmo * 100)}.`}
        </p>
        <button
          type="button"
          onClick={abrirEdicao}
          className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          <IconeLapis tamanho={13} />
          Editar meta
        </button>
      </div>
    </div>
  );
}
