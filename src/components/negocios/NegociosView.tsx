"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chamar, mensagemDeErro } from "@/lib/cliente";
import { ORIGENS, ORIGEM_LABEL } from "@/lib/empresas";
import { formatCurrency } from "@/lib/format";
import { STATUS_POR_TIPO, type Etapa, type Negocio, type Pipeline } from "@/lib/negocios";
import { rankEntre } from "@/lib/rank";
import MotivoPerdaModal from "../MotivoPerdaModal";
import NegocioDrawer from "../NegocioDrawer";
import NegocioFormModal from "../NegocioFormModal";
import {
  IconeAlerta,
  IconeCheck,
  IconeFechar,
  IconeImportar,
  IconeMais,
  IconeMoeda,
  IconeQuadro,
  IconeRelogio,
  IconeSobe,
} from "../icones";
import { EstadoVazio } from "../ui";
import { ListaNegocios } from "./ListaNegocios";
import { Quadro } from "./Quadro";
import {
  FAIXAS,
  FECHADOS_DIAS,
  ORDENS,
  compararRank,
  estaParado,
  filtrar,
  filtrosAtivos,
  lerFiltros,
  ordenar,
  ponderado,
  type Faixa,
  type Filtros,
  type Ordem,
} from "./util";

type Pendente = { negocioId: string; etapa: Etapa; antesDe: string | null };
type Aviso = { id: number; texto: string; tipo: "sucesso" | "info" | "erro" };

export default function NegociosView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filtrosUrl = lerFiltros(params);

  const [pipelines, setPipelines] = useState<Pipeline[] | null>(null);
  const [dados, setDados] = useState<{ pipelineId: string; negocios: Negocio[] } | null>(null);
  const [versao, setVersao] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState(filtrosUrl.busca);
  const [selecionado, setSelecionado] = useState<string | null>(() => params.get("negocio"));
  const [novo, setNovo] = useState<{ etapaId?: string } | null>(() => (params.get("novo") === "1" ? {} : null));
  const [perdaPendente, setPerdaPendente] = useState<Pendente | null>(null);
  const [recemMovido, setRecemMovido] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const colunas = useRef(new Map<string, HTMLElement>());
  const campoBusca = useRef<HTMLInputElement>(null);

  // ─── URL como fonte dos filtros (compartilhável, funciona com voltar/avançar) ─
  const atualizarUrl = useCallback(
    (mudancas: Record<string, string | null>) => {
      const p = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(mudancas)) {
        if (v === null || v === "") p.delete(k);
        else p.set(k, v);
      }
      const qs = p.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  // A busca filtra na hora; a URL acompanha com um pequeno atraso.
  useEffect(() => {
    if (busca.trim() === filtrosUrl.busca) return;
    const t = setTimeout(() => atualizarUrl({ q: busca.trim() || null }), 300);
    return () => clearTimeout(t);
  }, [busca, filtrosUrl.busca, atualizarUrl]);

  // "/" foca a busca (atalho comum em listas).
  useEffect(() => {
    function atalho(e: KeyboardEvent) {
      const alvo = e.target as HTMLElement;
      if (e.key !== "/" || alvo.closest("input, textarea, select, [contenteditable=true]")) return;
      e.preventDefault();
      campoBusca.current?.focus();
    }
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, []);

  // ─── Dados ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    chamar<Pipeline[]>("/api/pipelines")
      .then(setPipelines)
      .catch((e) => setErro(mensagemDeErro(e)));
  }, [versao]);

  const pipelineId =
    pipelines?.find((p) => p.id === params.get("pipeline"))?.id ?? pipelines?.[0]?.id ?? null;
  const pipeline = pipelines?.find((p) => p.id === pipelineId) ?? null;
  const etapas = useMemo(() => pipeline?.etapas ?? [], [pipeline]);

  useEffect(() => {
    if (!pipelineId) return;
    let cancelado = false;
    const qs = new URLSearchParams({ pipelineId, fechadosDias: String(FECHADOS_DIAS) });
    chamar<Negocio[]>(`/api/negocios?${qs}`)
      .then((lista) => {
        if (cancelado) return;
        setDados({ pipelineId, negocios: lista });
        setErro(null);
      })
      .catch((e) => !cancelado && setErro(mensagemDeErro(e)));
    return () => {
      cancelado = true;
    };
  }, [pipelineId, versao]);

  const negocios = useMemo(
    () => (dados && dados.pipelineId === pipelineId ? dados.negocios : []),
    [dados, pipelineId],
  );
  const carregando = !erro && (!pipelines || (pipelineId !== null && dados?.pipelineId !== pipelineId));

  const filtros: Filtros = { ...filtrosUrl, busca };
  // Filtrar/ordenar no cliente é barato (um pipeline de cada vez) e deixa a tela instantânea.
  const visiveis = filtrar(negocios, filtros);
  const ordenados = ordenar(visiveis, filtros.ordem);
  const porEtapa = new Map<string, Negocio[]>(etapas.map((e) => [e.id, []]));
  for (const n of ordenados) porEtapa.get(n.etapaId)?.push(n);

  // ─── Deep link vindo do Painel: rola até a etapa destacada ───────────────────
  const etapaFoco = params.get("etapa");
  useEffect(() => {
    if (carregando || !etapaFoco) return;
    // Rola só o trilho horizontal do quadro (scrollIntoView também mexe no zoom/viewport no mobile).
    const coluna = colunas.current.get(etapaFoco);
    const trilho = coluna?.parentElement;
    if (!coluna || !trilho) return;
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trilho.scrollTo({
      left: coluna.offsetLeft - trilho.offsetLeft - (trilho.clientWidth - coluna.clientWidth) / 2,
      behavior: suave ? "smooth" : "auto",
    });
  }, [carregando, etapaFoco]);

  // Aviso some sozinho.
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  useEffect(() => {
    if (!recemMovido) return;
    const t = setTimeout(() => setRecemMovido(null), 900);
    return () => clearTimeout(t);
  }, [recemMovido]);

  // ─── Mover (arrastar, ações rápidas, menu "Mover para…") ─────────────────────
  async function mover(negocioId: string, etapa: Etapa, antesDe: string | null, extra: Record<string, unknown> = {}) {
    const atual = negocios.find((n) => n.id === negocioId);
    if (!atual) return;
    const mudouEtapa = atual.etapaId !== etapa.id;

    if (etapa.tipo === "PERDIDO" && mudouEtapa && !extra.motivoPerdaId) {
      setPerdaPendente({ negocioId, etapa, antesDe });
      return;
    }

    // Posição calculada sobre a etapa completa (não só os cards filtrados).
    const daEtapa = negocios.filter((n) => n.etapaId === etapa.id).sort(compararRank);
    const semEle = daEtapa.filter((n) => n.id !== negocioId);
    let indice = antesDe ? semEle.findIndex((n) => n.id === antesDe) : semEle.length;
    if (indice < 0) indice = semEle.length;
    const antes = semEle[indice - 1] ?? null;
    const depois = semEle[indice] ?? null;
    if (!mudouEtapa && daEtapa.indexOf(atual) === indice) return;

    let rank = atual.rank;
    try {
      rank = rankEntre(antes?.rank ?? null, depois?.rank ?? null);
    } catch {
      // Ranks fora de ordem no cliente: o servidor decide e recarregamos.
    }

    // Atualização otimista com volta atrás em caso de erro.
    const anterior = dados;
    setDados((d) =>
      d && {
        ...d,
        negocios: d.negocios.map((n) =>
          n.id === negocioId
            ? {
                ...n,
                etapaId: etapa.id,
                rank,
                status: STATUS_POR_TIPO[etapa.tipo],
                etapaDesde: mudouEtapa ? new Date().toISOString() : n.etapaDesde,
                fechadoEm: etapa.tipo === "ABERTA" ? null : mudouEtapa ? new Date().toISOString() : n.fechadoEm,
              }
            : n,
        ),
      },
    );
    setRecemMovido(negocioId);

    try {
      await chamar(`/api/negocios/${negocioId}`, {
        method: "PATCH",
        body: { ...(mudouEtapa ? { etapaId: etapa.id } : {}), depoisDe: antes?.id ?? null, ...extra },
      });
      if (mudouEtapa) {
        setAviso({
          id: Date.now(),
          tipo: etapa.tipo === "GANHO" ? "sucesso" : "info",
          texto:
            etapa.tipo === "GANHO"
              ? `Negócio ganho: “${atual.titulo}”. Parabéns!`
              : etapa.tipo === "PERDIDO"
                ? `“${atual.titulo}” marcado como perdido.`
                : `“${atual.titulo}” movido para ${etapa.nome}.`,
        });
      }
      setVersao((v) => v + 1);
    } catch (e) {
      setDados(anterior);
      setAviso({ id: Date.now(), tipo: "erro", texto: `Não foi possível mover: ${mensagemDeErro(e)}` });
      throw e;
    }
  }

  function moverSemErro(negocioId: string, etapa: Etapa, antesDe: string | null) {
    mover(negocioId, etapa, antesDe).catch(() => {});
  }

  function trocarPipeline(id: string) {
    atualizarUrl({ pipeline: id, etapa: null });
  }

  function limparFiltros() {
    setBusca("");
    atualizarUrl({ q: null, origem: null, faixa: null, parados: null });
  }

  function fecharDrawer() {
    setSelecionado(null);
    if (params.get("negocio")) atualizarUrl({ negocio: null });
  }

  function fecharNovo() {
    setNovo(null);
    if (params.get("novo")) atualizarUrl({ novo: null });
  }

  // ─── Resumo (segue os filtros) ───────────────────────────────────────────────
  const abertos = visiveis.filter((n) => n.status === "ABERTO");
  const resumo = {
    aberto: abertos.reduce((acc, n) => acc + Number(n.valor), 0),
    ponderado: abertos.reduce((acc, n) => acc + ponderado(n, etapas), 0),
    quantidade: abertos.length,
    parados: abertos.filter(estaParado).length,
    ganho: visiveis.filter((n) => n.status === "GANHO").reduce((acc, n) => acc + Number(n.valor), 0),
  };
  const ativos = filtrosAtivos(filtros);
  const negocioPerdendo = perdaPendente ? negocios.find((n) => n.id === perdaPendente.negocioId) : null;

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Negócios</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Arraste os cards entre as etapas ou use “Mover”. Atalho: <kbd className="rounded border border-surface-border px-1 text-xs">/</kbd> para buscar.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pipelines && pipelines.length > 1 ? (
            <label>
              <span className="sr-only">Pipeline</span>
              <select className="input min-h-10 w-auto" value={pipelineId ?? ""} onChange={(e) => trocarPipeline(e.target.value)}>
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <button
            type="button"
            className="btn-primary inline-flex min-h-10 items-center gap-1.5"
            onClick={() => setNovo({})}
            disabled={!pipeline}
          >
            <IconeMais tamanho={16} />
            Novo negócio
          </button>
        </div>
      </div>

      {/* Resumo */}
      <section aria-label="Resumo" className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
        <Resumo icone={<IconeQuadro tamanho={15} />} titulo="Em aberto" valor={formatCurrency(resumo.aberto)} carregando={carregando} indisponivel={!!erro} />
        <Resumo
          icone={<IconeSobe tamanho={15} />}
          titulo="Previsão ponderada"
          valor={formatCurrency(resumo.ponderado)}
          dica="Valor × chance de cada etapa"
          carregando={carregando}
          indisponivel={!!erro}
        />
        <Resumo
          icone={<IconeMoeda tamanho={15} />}
          titulo="Negócios abertos"
          valor={resumo.quantidade.toLocaleString("pt-BR")}
          carregando={carregando}
          indisponivel={!!erro}
        />
        <button
          type="button"
          aria-pressed={filtros.parados}
          onClick={() => atualizarUrl({ parados: filtros.parados ? null : "1" })}
          className={`card flex min-w-0 items-center gap-3 p-3 text-left transition-colors sm:p-4 ${
            filtros.parados ? "border-amber-500/60 bg-amber-500/10" : "hover:border-amber-500/50"
          }`}
          title={filtros.parados ? "Mostrar todos" : "Mostrar só os parados"}
        >
          <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-warning-text sm:flex">
            <IconeRelogio tamanho={15} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Parados 14+ dias
            </span>
            <span className="block text-lg font-semibold tabular-nums">{carregando || erro ? "—" : resumo.parados}</span>
          </span>
          <span className="ml-auto hidden text-[11px] text-muted-foreground xl:block">{filtros.parados ? "filtrando" : "filtrar"}</span>
        </button>
        <Resumo
          icone={<IconeCheck tamanho={15} />}
          titulo={`Ganho em ${FECHADOS_DIAS} dias`}
          valor={formatCurrency(resumo.ganho)}
          carregando={carregando}
          indisponivel={!!erro}
          className="col-span-2 lg:col-span-1"
        />
      </section>

      {/* Filtros: uma linha, rolando na horizontal no mobile */}
      <div className="mt-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <label className="relative block lg:w-80">
          <span className="sr-only">Buscar negócio, empresa ou contato</span>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={campoBusca}
            type="search"
            className="input min-h-10 pl-9 pr-9"
            placeholder="Buscar negócio, empresa, contato…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          {busca ? (
            <button
              type="button"
              onClick={() => setBusca("")}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-muted"
              aria-label="Limpar busca"
            >
              <IconeFechar tamanho={14} />
            </button>
          ) : null}
        </label>

        <div className="relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-1 lg:overflow-visible lg:px-0">
          <label className="shrink-0">
            <span className="sr-only">Origem</span>
            <select
              className={`input min-h-10 w-auto ${filtros.origem ? "border-brand-teal" : ""}`}
              value={filtros.origem}
              onChange={(e) => atualizarUrl({ origem: e.target.value || null })}
            >
              <option value="">Todas as origens</option>
              {ORIGENS.map((o) => (
                <option key={o} value={o}>
                  {ORIGEM_LABEL[o]}
                </option>
              ))}
              <option value="sem">Sem origem</option>
            </select>
          </label>
          <label className="shrink-0">
            <span className="sr-only">Faixa de valor</span>
            <select
              className={`input min-h-10 w-auto ${filtros.faixa ? "border-brand-teal" : ""}`}
              value={filtros.faixa}
              onChange={(e) => atualizarUrl({ faixa: (e.target.value as Faixa) || null })}
            >
              <option value="">Qualquer valor</option>
              {Object.entries(FAIXAS).map(([id, f]) => (
                <option key={id} value={id}>
                  {f.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className="shrink-0">
            <span className="sr-only">Ordenar por</span>
            <select
              className="input min-h-10 w-auto"
              value={filtros.ordem}
              onChange={(e) => atualizarUrl({ ordem: e.target.value === "manual" ? null : (e.target.value as Ordem) })}
            >
              {Object.entries(ORDENS).map(([id, rotulo]) => (
                <option key={id} value={id}>
                  {rotulo}
                </option>
              ))}
            </select>
          </label>
          {ativos ? (
            <button type="button" onClick={limparFiltros} className="btn-ghost inline-flex min-h-10 shrink-0 items-center gap-1.5">
              <IconeFechar tamanho={14} />
              Limpar filtros
            </button>
          ) : null}

          <div className="segmentado ml-auto shrink-0" role="group" aria-label="Visualização">
            {(["quadro", "lista"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={filtros.visao === v}
                onClick={() => atualizarUrl({ visao: v === "quadro" ? null : v })}
                className="min-h-9"
              >
                {v === "quadro" ? "Quadro" : "Lista"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {ativos && !carregando ? (
        <p role="status" className="mt-3 text-xs text-muted-foreground">
          Mostrando <strong className="text-foreground">{visiveis.length}</strong> de {negocios.length} negócio
          {negocios.length === 1 ? "" : "s"}.
        </p>
      ) : null}

      {erro ? (
        <div role="alert" className="card mt-4 flex flex-col items-start gap-3 border-red-400/40 p-4 sm:flex-row sm:items-center">
          <IconeAlerta className="text-danger-text" />
          <p className="flex-1 text-sm">
            <strong className="font-semibold">Não foi possível carregar os negócios.</strong> {erro}
          </p>
          <button
            type="button"
            onClick={() => {
              setErro(null);
              setVersao((v) => v + 1);
            }}
            className="btn-ghost min-h-10"
          >
            Tentar de novo
          </button>
        </div>
      ) : null}

      {!carregando && !erro && pipeline && !negocios.length ? (
        <section className="card mt-4 p-6">
          <EstadoVazio
            icone={<IconeQuadro />}
            titulo="Nenhum negócio neste pipeline ainda"
            descricao="Crie o primeiro negócio ou importe uma planilha. Os cards aparecem aqui, separados por etapa."
            acao={
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" className="btn-primary inline-flex min-h-10 items-center gap-1.5" onClick={() => setNovo({})}>
                  <IconeMais tamanho={16} />
                  Novo negócio
                </button>
                <Link href="/importar" className="btn-ghost inline-flex min-h-10 items-center gap-1.5">
                  <IconeImportar tamanho={16} />
                  Importar planilha
                </Link>
              </div>
            }
          />
        </section>
      ) : ativos && !carregando && !visiveis.length && negocios.length ? (
        <section className="card mt-4 p-4">
          <EstadoVazio
            compacto
            titulo="Nenhum negócio com esses filtros"
            descricao="Tente outra busca ou remova algum filtro."
            acao={
              <button type="button" className="btn-ghost min-h-10" onClick={limparFiltros}>
                Limpar filtros
              </button>
            }
          />
        </section>
      ) : filtros.visao === "lista" ? (
        <ListaNegocios
          negocios={ordenados}
          etapas={etapas}
          carregando={carregando}
          onAbrir={setSelecionado}
          onMover={(id, etapa) => moverSemErro(id, etapa, null)}
        />
      ) : !erro ? (
        <Quadro
          etapas={etapas.length ? etapas : ESQUELETO_ETAPAS}
          colunas={porEtapa}
          ordemManual={filtros.ordem === "manual"}
          carregando={carregando}
          etapaFoco={etapaFoco}
          recemMovido={recemMovido}
          colunaRef={(id, el) => {
            if (el) colunas.current.set(id, el);
            else colunas.current.delete(id);
          }}
          onAbrir={setSelecionado}
          onMover={moverSemErro}
          onNovo={(etapaId) => setNovo({ etapaId })}
        />
      ) : null}

      {/* Modais e painel lateral */}
      {novo && pipeline ? (
        <NegocioFormModal
          pipeline={pipeline}
          etapaInicial={novo.etapaId}
          onFechar={fecharNovo}
          onSalvo={(n) => {
            fecharNovo();
            setRecemMovido(n.id);
            setAviso({ id: Date.now(), tipo: "sucesso", texto: `Negócio “${n.titulo}” criado.` });
            setVersao((v) => v + 1);
          }}
        />
      ) : null}

      {selecionado ? (
        <NegocioDrawer
          negocioId={selecionado}
          etapas={etapas}
          onFechar={fecharDrawer}
          onAlterado={() => setVersao((v) => v + 1)}
        />
      ) : null}

      {perdaPendente && negocioPerdendo ? (
        <MotivoPerdaModal
          titulo={negocioPerdendo.titulo}
          onFechar={() => setPerdaPendente(null)}
          onConfirmar={async (motivoPerdaId, motivoPerdaDetalhe) => {
            await mover(perdaPendente.negocioId, perdaPendente.etapa, perdaPendente.antesDe, {
              motivoPerdaId,
              motivoPerdaDetalhe,
            });
            setPerdaPendente(null);
          }}
        />
      ) : null}

      {/* Aviso discreto (toast) */}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {aviso ? (
          <div
            key={aviso.id}
            className={`surgir pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border px-4 py-3 text-sm shadow-xl ${
              aviso.tipo === "erro"
                ? "border-red-400/40 bg-surface text-danger-text"
                : "border-surface-border bg-brand-navy text-white"
            }`}
          >
            {aviso.tipo === "sucesso" ? (
              <IconeCheck tamanho={16} className="text-[#22b85a]" />
            ) : aviso.tipo === "erro" ? (
              <IconeAlerta tamanho={16} />
            ) : null}
            <span>{aviso.texto}</span>
            <button
              type="button"
              onClick={() => setAviso(null)}
              className="ml-2 rounded p-1 opacity-70 hover:opacity-100"
              aria-label="Fechar aviso"
            >
              <IconeFechar tamanho={14} />
            </button>
          </div>
        ) : null}
      </div>
    </main>
  );
}

/** Colunas fantasmas enquanto os pipelines carregam. */
const ESQUELETO_ETAPAS: Etapa[] = ["a", "b", "c", "d"].map((id, i) => ({
  id: `esqueleto-${id}`,
  pipelineId: "",
  nome: "Carregando…",
  tipo: "ABERTA",
  ordem: i,
  probabilidade: null,
  cor: "var(--surface-border)",
}));

function Resumo({
  icone,
  titulo,
  valor,
  dica,
  carregando,
  indisponivel = false,
  className = "",
}: {
  icone: React.ReactNode;
  titulo: string;
  valor: string;
  dica?: string;
  carregando: boolean;
  indisponivel?: boolean;
  className?: string;
}) {
  return (
    <div className={`card flex min-w-0 items-center gap-3 p-3 sm:p-4 ${className}`} title={dica}>
      <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal-ink sm:flex">
        {icone}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</p>
        {carregando ? (
          <span className="skeleton mt-1 block h-5 w-24" aria-hidden="true" />
        ) : (
          <p className="truncate text-lg font-semibold tabular-nums" title={indisponivel ? undefined : valor}>
            {indisponivel ? "—" : valor}
          </p>
        )}
      </div>
    </div>
  );
}
