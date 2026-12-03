import { prisma } from "@/lib/db";
import { ORIGEM_LABEL } from "@/lib/empresas";
import { valorPonderado } from "@/lib/negocios";
import { naoEncontrado } from "@/server/erros";
import { pipelinePadrao } from "@/server/pipelines";

const DIA = 86_400_000;
/** Mesmo limite do destaque no quadro. */
const DIAS_PARADO = 14;
/** Janela de "fecha em breve" no bloco Precisa de atenção. */
const DIAS_PROXIMOS = 7;
/** Quantos itens cada lista de atenção devolve (o total vem à parte). */
const LIMITE_ATENCAO = 8;
/** Fuso usado para agrupar por dia/mês (o servidor roda em UTC). */
const FUSO_MS = -3 * 3_600_000;

export const PERIODOS = [7, 30, 90] as const;
export type Periodo = (typeof PERIODOS)[number];

/**
 * Métricas de um pipeline, calculadas a partir dos negócios e do HistoricoEtapa.
 *
 * Alcance do funil: um negócio "chegou" a uma etapa se em algum momento esteve nela ou em
 * etapa posterior (funil sequencial). Isso cobre os negócios migrados, que só têm o registro
 * da etapa em que estavam. A etapa de Perdido não conta como avanço.
 *
 * Período (opcional, em dias): sem período, tudo é calculado sobre todos os negócios (comportamento
 * original). Com período:
 * - ganhos, perdidos, conversão, ticket, ciclo e motivos de perda usam negócios FECHADOS no período;
 * - funil (alcance) e origens usam negócios CRIADOS no período (coorte);
 * - "em aberto", previsão, parados e a coluna "agora" das etapas são retrato do momento.
 * `comparativo` traz os mesmos indicadores da janela anterior de mesmo tamanho.
 */
export async function metricasDoPipeline(pipelineId?: string, periodoDias?: Periodo | null) {
  const pipeline = pipelineId
    ? await prisma.pipeline.findUnique({ where: { id: pipelineId }, include: { etapas: { orderBy: { ordem: "asc" } } } })
    : await pipelinePadrao();
  if (!pipeline) throw naoEncontrado("Pipeline não encontrado");

  const negocios = await prisma.negocio.findMany({
    where: { pipelineId: pipeline.id, arquivadoEm: null },
    include: {
      historico: { orderBy: { em: "asc" } },
      motivoPerda: { select: { nome: true } },
      empresa: { select: { id: true, nome: true } },
    },
  });
  type N = (typeof negocios)[number];

  const agora = Date.now();
  const inicio = periodoDias ? agora - periodoDias * DIA : null;
  const inicioAnterior = periodoDias ? agora - 2 * periodoDias * DIA : null;
  /** Sem início (tudo), não filtra por data — inclui negócios migrados sem fechadoEm. */
  const entre = (d: Date | null, de: number | null, ate: number) =>
    de === null || (!!d && d.getTime() >= de && d.getTime() < ate);

  const etapaPorId = new Map(pipeline.etapas.map((e) => [e.id, e]));
  const abertos = negocios.filter((n) => n.status === "ABERTO");
  const soma = (lista: N[]) => lista.reduce((acc, n) => acc + Number(n.valor), 0);
  const media = (xs: number[] | undefined) => (xs?.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

  /** Indicadores de resultado numa janela [de, ate). */
  function resultado(de: number | null, ate: number) {
    const ganhos = negocios.filter((n) => n.status === "GANHO" && entre(n.fechadoEm, de, ate));
    const perdidos = negocios.filter((n) => n.status === "PERDIDO" && entre(n.fechadoEm, de, ate));
    const criados = negocios.filter((n) => entre(n.createdAt, de, ate));
    const ciclos = ganhos
      .filter((n) => n.fechadoEm)
      .map((n) => Math.max(0, (n.fechadoEm!.getTime() - n.createdAt.getTime()) / DIA));
    return {
      ganhos,
      perdidos,
      criados,
      ganhosValor: soma(ganhos),
      ticketMedio: ganhos.length ? soma(ganhos) / ganhos.length : 0,
      taxaConversao: ganhos.length + perdidos.length ? (ganhos.length / (ganhos.length + perdidos.length)) * 100 : null,
      cicloMedioDias: media(ciclos),
    };
  }

  const atual = resultado(inicio, agora + 1);
  const anterior = inicio !== null ? resultado(inicioAnterior, inicio) : null;
  const coorte = inicio === null ? negocios : atual.criados;

  // Alcance: maior ordem atingida por negócio (desconsiderando Perdido).
  const maiorOrdem = new Map(
    negocios.map((n) => {
      const ordens = [...n.historico.map((h) => h.paraEtapaId), n.etapaId]
        .map((id) => (id ? etapaPorId.get(id) : undefined))
        .filter((e) => e && e.tipo !== "PERDIDO")
        .map((e) => e!.ordem);
      return [n.id, ordens.length ? Math.max(...ordens) : -1];
    }),
  );

  // Tempo em cada etapa: do registro de entrada até o próximo (ou até agora, se ainda está lá).
  const tempos = new Map<string, number[]>();
  for (const n of negocios) {
    n.historico.forEach((h, i) => {
      if (!h.paraEtapaId) return;
      const saida = n.historico[i + 1]?.em ?? (n.status === "ABERTO" ? new Date() : null);
      if (!saida) return;
      const lista = tempos.get(h.paraEtapaId) ?? [];
      lista.push((saida.getTime() - h.em.getTime()) / DIA);
      tempos.set(h.paraEtapaId, lista);
    });
  }

  const perdidosCoorte = coorte.filter((n) => n.status === "PERDIDO").length;
  const etapas = pipeline.etapas.map((etapa) => {
    const atuais = negocios.filter((n) => n.etapaId === etapa.id);
    return {
      id: etapa.id,
      nome: etapa.nome,
      tipo: etapa.tipo,
      cor: etapa.cor,
      probabilidade: etapa.probabilidade,
      quantidade: atuais.length,
      valor: soma(atuais),
      alcance:
        etapa.tipo === "PERDIDO"
          ? perdidosCoorte
          : coorte.filter((n) => (maiorOrdem.get(n.id) ?? -1) >= etapa.ordem).length,
      diasMedios: etapa.tipo === "ABERTA" ? media(tempos.get(etapa.id)) : null,
    };
  });

  const contar = <K extends string>(chaves: K[]) => {
    const mapa = new Map<K, number>();
    for (const k of chaves) mapa.set(k, (mapa.get(k) ?? 0) + 1);
    return [...mapa].map(([nome, quantidade]) => ({ nome, quantidade })).sort((a, b) => b.quantidade - a.quantidade);
  };

  // ─── Série temporal ────────────────────────────────────────────────────────
  const serie = montarSerie(negocios, periodoDias ?? null, agora);

  // ─── Precisa de atenção (retrato do momento) ───────────────────────────────
  // previsaoFechamento é @db.Date (meia-noite UTC do dia): compara com "hoje" no mesmo formato.
  const hojeLocal = inicioDoDia(agora) + FUSO_MS;
  const resumo = (n: N) => ({
    id: n.id,
    titulo: n.titulo,
    empresa: n.empresa.nome,
    etapaId: n.etapaId,
    etapa: etapaPorId.get(n.etapaId)?.nome ?? "",
    valor: Number(n.valor),
    etapaDesde: n.etapaDesde.toISOString(),
    previsaoFechamento: n.previsaoFechamento ? n.previsaoFechamento.toISOString().slice(0, 10) : null,
  });
  const parados = abertos
    .filter((n) => agora - n.etapaDesde.getTime() >= DIAS_PARADO * DIA)
    .sort((a, b) => a.etapaDesde.getTime() - b.etapaDesde.getTime());
  const diaPrevisao = (n: N) => n.previsaoFechamento!.getTime();
  const atrasados = abertos
    .filter((n) => n.previsaoFechamento && diaPrevisao(n) < hojeLocal)
    .sort((a, b) => diaPrevisao(a) - diaPrevisao(b));
  const proximos = abertos
    .filter((n) => n.previsaoFechamento && diaPrevisao(n) >= hojeLocal && diaPrevisao(n) < hojeLocal + (DIAS_PROXIMOS + 1) * DIA)
    .sort((a, b) => diaPrevisao(a) - diaPrevisao(b));

  // ─── Mês corrente (para a meta) ────────────────────────────────────────────
  const inicioMes = inicioDoMes(agora);
  const ganhosMes = negocios.filter((n) => n.status === "GANHO" && n.fechadoEm && n.fechadoEm.getTime() >= inicioMes);

  const ganhosTodos = negocios.filter((n) => n.status === "GANHO");
  const perdidosTodos = negocios.filter((n) => n.status === "PERDIDO");
  // Compatível com o formato anterior: sem período, ganhos/perdidos são de todo o histórico.
  const ganhosP = inicio === null ? ganhosTodos : atual.ganhos;
  const perdidosP = inicio === null ? perdidosTodos : atual.perdidos;

  return {
    pipeline: { id: pipeline.id, nome: pipeline.nome },
    periodoDias: periodoDias ?? null,
    total: negocios.length,
    abertos: { quantidade: abertos.length, valor: soma(abertos) },
    previsaoPonderada: abertos.reduce(
      (acc, n) => acc + valorPonderado(n.valor.toString(), etapaPorId.get(n.etapaId)?.probabilidade ?? null),
      0,
    ),
    parados: parados.length,
    criados: coorte.length,
    ganhos: { quantidade: ganhosP.length, valor: soma(ganhosP) },
    perdidos: { quantidade: perdidosP.length, valor: soma(perdidosP) },
    ticketMedio: atual.ticketMedio,
    taxaConversao: atual.taxaConversao,
    cicloMedioDias: atual.cicloMedioDias,
    comparativo: anterior
      ? {
          criados: anterior.criados.length,
          ganhosValor: anterior.ganhosValor,
          ganhosQuantidade: anterior.ganhos.length,
          perdidosQuantidade: anterior.perdidos.length,
          ticketMedio: anterior.ticketMedio,
          taxaConversao: anterior.taxaConversao,
        }
      : null,
    etapas,
    motivosPerda: contar(perdidosP.map((n) => n.motivoPerda?.nome ?? "Sem motivo")),
    origens: contar(coorte.map((n) => (n.origem ? ORIGEM_LABEL[n.origem] : "Sem origem"))),
    serie,
    atencao: {
      parados: { total: parados.length, itens: parados.slice(0, LIMITE_ATENCAO).map(resumo) },
      atrasados: { total: atrasados.length, itens: atrasados.slice(0, LIMITE_ATENCAO).map(resumo) },
      proximos: { total: proximos.length, itens: proximos.slice(0, LIMITE_ATENCAO).map(resumo) },
    },
    mesAtual: { ganhoValor: soma(ganhosMes), ganhoQuantidade: ganhosMes.length },
    /** Lista leve para o painel lateral do funil (abertos + fechados no período). */
    negocios: negocios
      .filter((n) => n.status === "ABERTO" || inicio === null || entre(n.fechadoEm, inicio, agora + 1))
      .map((n) => ({ ...resumo(n), status: n.status, fechadoEm: n.fechadoEm?.toISOString() ?? null })),
  };
}

/** Meia-noite do dia (no fuso local do CRM), em ms UTC. */
function inicioDoDia(ms: number) {
  const local = ms + FUSO_MS;
  return local - (((local % DIA) + DIA) % DIA) - FUSO_MS;
}

function inicioDoMes(ms: number) {
  const d = new Date(ms + FUSO_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - FUSO_MS;
}

type Ponto = { inicio: string; fim: string; criados: number; ganhos: number; perdidos: number; valorGanho: number };

/**
 * Agrupa criados/ganhos/perdidos no tempo: por dia (7 e 30 dias), por semana (90 dias) ou
 * por mês (tudo, desde o primeiro negócio, mínimo de 6 meses).
 */
function montarSerie(
  negocios: { createdAt: Date; fechadoEm: Date | null; status: string; valor: unknown }[],
  periodoDias: number | null,
  agora: number,
): { granularidade: "dia" | "semana" | "mes"; pontos: Ponto[] } {
  const limites: number[] = [];
  let granularidade: "dia" | "semana" | "mes";
  const amanha = inicioDoDia(agora) + DIA;

  if (periodoDias && periodoDias <= 31) {
    granularidade = "dia";
    for (let i = periodoDias; i >= 0; i--) limites.push(amanha - i * DIA);
  } else if (periodoDias) {
    granularidade = "semana";
    const semanas = Math.ceil(periodoDias / 7);
    for (let i = semanas; i >= 0; i--) limites.push(amanha - i * 7 * DIA);
  } else {
    granularidade = "mes";
    const primeiro = negocios.reduce((min, n) => Math.min(min, n.createdAt.getTime()), agora);
    const d0 = new Date(primeiro + FUSO_MS);
    const d1 = new Date(agora + FUSO_MS);
    let meses = (d1.getUTCFullYear() - d0.getUTCFullYear()) * 12 + d1.getUTCMonth() - d0.getUTCMonth() + 1;
    meses = Math.min(Math.max(meses, 6), 36);
    for (let i = meses - 1; i >= -1; i--) {
      limites.push(Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth() - i, 1) - FUSO_MS);
    }
  }

  const pontos: Ponto[] = [];
  for (let i = 0; i < limites.length - 1; i++) {
    const de = limites[i];
    const ate = limites[i + 1];
    const dentro = (d: Date | null) => !!d && d.getTime() >= de && d.getTime() < ate;
    const ganhos = negocios.filter((n) => n.status === "GANHO" && dentro(n.fechadoEm));
    pontos.push({
      inicio: new Date(de).toISOString(),
      fim: new Date(ate).toISOString(),
      criados: negocios.filter((n) => dentro(n.createdAt)).length,
      ganhos: ganhos.length,
      perdidos: negocios.filter((n) => n.status === "PERDIDO" && dentro(n.fechadoEm)).length,
      valorGanho: ganhos.reduce((acc, n) => acc + Number(n.valor), 0),
    });
  }
  return { granularidade, pontos };
}

export type Metricas = Awaited<ReturnType<typeof metricasDoPipeline>>;
export type ResumoNegocio = Metricas["negocios"][number];
