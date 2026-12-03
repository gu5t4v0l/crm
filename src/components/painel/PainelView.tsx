"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { chamar, mensagemDeErro } from "@/lib/cliente";
import { formatNumero } from "@/lib/format";
import type { Pipeline } from "@/lib/negocios";
import type { Metricas } from "@/server/metricas";
import NegocioDrawer from "../NegocioDrawer";
import {
  IconeAlerta,
  IconeCheck,
  IconeMais,
  IconeMoeda,
  IconePercentual,
  IconeQuadro,
  IconeRecarregar,
  IconeRelogio,
  IconeSobe,
} from "../icones";
import { Esqueleto, EstadoVazio } from "../ui";
import { PrecisaDeAtencao } from "./Atencao";
import { EtapaDrawer, Funil } from "./Funil";
import { LinhaDoTempo, MotivosPerda, RoscaOrigens } from "./Graficos";
import { useNoCliente } from "./hooks";
import { CartaoKpi } from "./Kpis";
import { MetaMensal } from "./Meta";
import { TabelaEtapas } from "./TabelaEtapas";
import { moedaKpi, plural, porcentagem } from "./formatos";

const PERIODOS = [
  { valor: "7", rotulo: "7 dias" },
  { valor: "30", rotulo: "30 dias" },
  { valor: "90", rotulo: "90 dias" },
  { valor: "tudo", rotulo: "Tudo" },
] as const;
type PeriodoEscolhido = (typeof PERIODOS)[number]["valor"];

function saudacao() {
  const h = new Date().getHours();
  return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function dataDeHoje() {
  const texto = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function PainelView() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [pipelineId, setPipelineId] = useState<string>("");
  const [periodo, setPeriodo] = useState<PeriodoEscolhido>("30");
  const [versao, setVersao] = useState(0);
  const [metricas, setMetricas] = useState<Metricas | null>(null);
  const [atualizando, setAtualizando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [etapaAberta, setEtapaAberta] = useState<string | null>(null);
  const [negocioAberto, setNegocioAberto] = useState<string | null>(null);

  const ola = useNoCliente(saudacao, "Olá");
  const hoje = useNoCliente(dataDeHoje, "");

  useEffect(() => {
    chamar<Pipeline[]>("/api/pipelines").then(setPipelines).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelado = false;
    const params = new URLSearchParams();
    if (pipelineId) params.set("pipelineId", pipelineId);
    if (periodo !== "tudo") params.set("periodo", periodo);
    chamar<Metricas>(`/api/metricas?${params}`)
      .then((m) => {
        if (cancelado) return;
        setMetricas(m);
        setErro(null);
      })
      .catch((e) => !cancelado && setErro(mensagemDeErro(e)))
      .finally(() => !cancelado && setAtualizando(false));
    return () => {
      cancelado = true;
    };
  }, [pipelineId, periodo, versao]);

  function recarregar() {
    setAtualizando(true);
    setVersao((v) => v + 1);
  }

  const pipelineAtual = metricas ? pipelines.find((p) => p.id === metricas.pipeline.id) : undefined;
  const etapaSelecionada = metricas?.etapas.find((e) => e.id === etapaAberta) ?? null;
  const rotuloPeriodo = periodo === "tudo" ? "todo o histórico" : `últimos ${periodo} dias`;
  const comparacao = periodo === "tudo" ? undefined : `vs ${periodo} dias anteriores`;

  return (
    <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">
      {/* Cabeçalho: saudação + filtros numa linha só */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="min-h-5 text-sm text-muted-foreground">{hoje}</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {ola}! <span className="text-muted-foreground">Este é o seu painel.</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pipelines.length > 1 ? (
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">Pipeline</span>
              <select
                className="input min-h-10 w-auto"
                value={pipelineId || metricas?.pipeline.id || ""}
                onChange={(e) => {
                  setAtualizando(true);
                  setPipelineId(e.target.value);
                }}
              >
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="segmentado" role="group" aria-label="Período">
            {PERIODOS.map((p) => (
              <button
                key={p.valor}
                type="button"
                aria-pressed={periodo === p.valor}
                onClick={() => {
                  if (periodo === p.valor) return;
                  setAtualizando(true);
                  setPeriodo(p.valor);
                }}
                className="min-h-9"
              >
                {p.rotulo}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={recarregar}
            className="btn-ghost inline-flex min-h-10 items-center px-2.5"
            aria-label="Atualizar dados"
            title="Atualizar dados"
          >
            <IconeRecarregar tamanho={16} className={atualizando && metricas ? "animate-spin" : undefined} />
          </button>
        </div>
      </div>

      {erro ? (
        <div role="alert" className="card mt-6 flex flex-col items-start gap-3 border-red-400/40 p-4 sm:flex-row sm:items-center">
          <IconeAlerta className="text-danger-text" />
          <p className="flex-1 text-sm">
            <strong className="font-semibold">Não foi possível carregar o painel.</strong> {erro}
          </p>
          <button type="button" onClick={recarregar} className="btn-ghost min-h-10">
            Tentar de novo
          </button>
        </div>
      ) : null}

      {!metricas ? (
        erro ? null : <EsqueletoPainel />
      ) : !metricas.total ? (
        <section className="card mt-6 p-6">
          <EstadoVazio
            icone={<IconeQuadro />}
            titulo="Seu painel ganha vida com os primeiros negócios"
            descricao="Cadastre um negócio no quadro ou importe uma planilha. Funil, metas e gráficos aparecem aqui automaticamente."
            acao={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/negocios?novo=1" className="btn-primary inline-flex min-h-10 items-center gap-1.5">
                  <IconeMais tamanho={16} />
                  Criar negócio
                </Link>
                <Link href="/importar" className="btn-ghost inline-flex min-h-10 items-center">
                  Importar planilha
                </Link>
              </div>
            }
          />
        </section>
      ) : (
        <div
          className={`transition-opacity duration-200 ${atualizando ? "opacity-60" : "opacity-100"}`}
          aria-busy={atualizando}
        >
          {/* KPIs */}
          <section aria-label="Indicadores" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <CartaoKpi
              destaque
              titulo="Em aberto"
              icone={<IconeQuadro tamanho={16} />}
              valor={metricas.abertos.valor}
              formatar={moedaKpi}
              rodape={`${plural(metricas.abertos.quantidade, "negócio", "negócios")} · ponderado ${moedaKpi(metricas.previsaoPonderada)}`}
            />
            <CartaoKpi
              titulo="Ganho"
              icone={<IconeCheck tamanho={16} />}
              valor={metricas.ganhos.valor}
              formatar={moedaKpi}
              serie={metricas.serie.pontos.map((p) => p.valorGanho)}
              corSerie="var(--chart-ganho)"
              variacao={
                metricas.comparativo
                  ? { tipo: "percentual", atual: metricas.ganhos.valor, anterior: metricas.comparativo.ganhosValor }
                  : null
              }
              rotuloComparacao={comparacao}
              rodape={plural(metricas.ganhos.quantidade, "negócio", "negócios")}
            />
            <CartaoKpi
              titulo="Novos"
              icone={<IconeMais tamanho={16} />}
              valor={metricas.criados}
              formatar={(v) => Math.round(v).toLocaleString("pt-BR")}
              serie={metricas.serie.pontos.map((p) => p.criados)}
              corSerie="var(--chart-criado)"
              variacao={
                metricas.comparativo ? { tipo: "percentual", atual: metricas.criados, anterior: metricas.comparativo.criados } : null
              }
              rotuloComparacao={comparacao}
              rodape={periodo === "tudo" ? "desde o início" : `nos ${rotuloPeriodo}`}
            />
            <CartaoKpi
              titulo="Conversão"
              icone={<IconePercentual tamanho={16} />}
              valor={metricas.taxaConversao}
              formatar={(v) => porcentagem(v, 1)}
              variacao={
                metricas.comparativo
                  ? { tipo: "pontos", atual: metricas.taxaConversao, anterior: metricas.comparativo.taxaConversao }
                  : null
              }
              rotuloComparacao={comparacao}
              rodape={`${metricas.ganhos.quantidade} ganhos · ${metricas.perdidos.quantidade} perdidos`}
            />
            <CartaoKpi
              titulo="Ticket médio"
              icone={<IconeMoeda tamanho={16} />}
              valor={metricas.ganhos.quantidade ? metricas.ticketMedio : null}
              formatar={moedaKpi}
              variacao={
                metricas.comparativo && metricas.comparativo.ticketMedio
                  ? { tipo: "percentual", atual: metricas.ticketMedio, anterior: metricas.comparativo.ticketMedio }
                  : null
              }
              rotuloComparacao={comparacao}
              rodape="dos negócios ganhos"
            />
            <CartaoKpi
              titulo="Ciclo médio"
              icone={<IconeRelogio tamanho={16} />}
              valor={metricas.cicloMedioDias}
              formatar={(v) => `${formatNumero(v)} dias`}
              rodape={
                metricas.parados ? (
                  <span className="font-medium text-warning-text">{plural(metricas.parados, "parado", "parados")} há 14+ dias</span>
                ) : (
                  "da criação ao ganho"
                )
              }
            />
          </section>

          {/* Funil + atenção */}
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <Bloco
              className="lg:col-span-7"
              titulo="Funil de vendas"
              descricao="Clique numa etapa para ver os negócios dela."
            >
              <Funil
                etapas={metricas.etapas}
                rotuloCoorte={
                  periodo === "tudo"
                    ? "Quantos negócios chegaram a cada etapa (todo o histórico)."
                    : `Negócios criados nos ${rotuloPeriodo}: quantos chegaram a cada etapa.`
                }
                onEscolher={setEtapaAberta}
              />
            </Bloco>
            <Bloco className="lg:col-span-5" titulo="Precisa de atenção" descricao="Retrato de agora, independente do período.">
              <PrecisaDeAtencao atencao={metricas.atencao} onAbrirNegocio={setNegocioAberto} />
            </Bloco>
          </div>

          {/* Linha do tempo + meta */}
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <Bloco className="lg:col-span-8" titulo="Movimento no período" descricao={`Negócios criados, ganhos e perdidos nos ${rotuloPeriodo}.`}>
              <LinhaDoTempo serie={metricas.serie} />
            </Bloco>
            <Bloco
              className="lg:col-span-4"
              titulo="Meta do mês"
              descricao="Valor ganho no mês corrente."
              icone={<IconeSobe tamanho={16} />}
            >
              <MetaMensal
                pipelineId={metricas.pipeline.id}
                ganhoValor={metricas.mesAtual.ganhoValor}
                ganhoQuantidade={metricas.mesAtual.ganhoQuantidade}
              />
            </Bloco>
          </div>

          {/* Origem + perdas */}
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Bloco titulo="De onde vêm os negócios" descricao={`Origem dos negócios criados (${rotuloPeriodo}).`}>
              <RoscaOrigens origens={metricas.origens} />
            </Bloco>
            <Bloco titulo="Por que perdemos" descricao={`Motivos de perda (${rotuloPeriodo}).`}>
              <MotivosPerda motivos={metricas.motivosPerda} />
            </Bloco>
          </div>

          <Bloco className="mt-4" titulo="Por etapa" descricao="“Agora” é o retrato atual; “Chegaram” segue o período escolhido.">
            <TabelaEtapas etapas={metricas.etapas} onEscolher={setEtapaAberta} />
          </Bloco>
        </div>
      )}

      {etapaSelecionada && metricas ? (
        <EtapaDrawer
          etapa={etapaSelecionada}
          pipelineId={metricas.pipeline.id}
          negocios={metricas.negocios}
          onFechar={() => setEtapaAberta(null)}
          onAbrirNegocio={(id) => {
            setEtapaAberta(null);
            setNegocioAberto(id);
          }}
        />
      ) : null}

      {negocioAberto ? (
        <NegocioDrawer
          negocioId={negocioAberto}
          etapas={pipelineAtual?.etapas ?? []}
          onFechar={() => setNegocioAberto(null)}
          onAlterado={recarregar}
        />
      ) : null}
    </main>
  );
}

function Bloco({
  titulo,
  descricao,
  icone,
  className = "",
  children,
}: {
  titulo: string;
  descricao?: string;
  icone?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`card min-w-0 p-4 sm:p-5 ${className}`}>
      <header className="mb-4">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {icone ? <span className="text-brand-teal-ink">{icone}</span> : null}
          {titulo}
        </h2>
        {descricao ? <p className="mt-0.5 text-xs text-muted-foreground">{descricao}</p> : null}
      </header>
      {children}
    </section>
  );
}

function EsqueletoPainel() {
  return (
    <div role="status" aria-live="polite" className="mt-6">
      <span className="sr-only">Carregando painel…</span>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="card p-4">
            <div className="flex items-center gap-2">
              <Esqueleto className="h-8 w-8" />
              <Esqueleto className="h-3 w-20" />
            </div>
            <Esqueleto className="mt-4 h-7 w-32" />
            <Esqueleto className="mt-3 h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-7">
          <Esqueleto className="h-4 w-40" />
          {["w-full", "w-4/5", "w-1/2", "w-1/3"].map((w) => (
            <Esqueleto key={w} className={`mt-4 h-8 ${w}`} />
          ))}
        </div>
        <div className="card p-5 lg:col-span-5">
          <Esqueleto className="h-4 w-40" />
          {[0, 1, 2, 3].map((i) => (
            <Esqueleto key={i} className="mt-4 h-10 w-full" />
          ))}
        </div>
      </div>
      <div className="card mt-4 p-5">
        <Esqueleto className="h-4 w-48" />
        <Esqueleto className="mt-4 h-56 w-full" />
      </div>
    </div>
  );
}
