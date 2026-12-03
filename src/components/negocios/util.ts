import { ORIGENS, type Origem } from "@/lib/empresas";
import { diasDesde } from "@/lib/format";
import { valorPonderado, type Etapa, type Negocio } from "@/lib/negocios";

/** Ganho/Perdido mostram só os fechados recentes; o histórico completo fica no Painel. */
export const FECHADOS_DIAS = 30;
/** A partir de quantos dias parado na etapa o card ganha destaque (mesmo limite do Painel). */
export const DIAS_ALERTA = 14;

export const FAIXAS = {
  ate5: { rotulo: "Até R$ 5 mil", min: 0, max: 5_000 },
  "5a20": { rotulo: "R$ 5 mil a 20 mil", min: 5_000, max: 20_000 },
  "20a50": { rotulo: "R$ 20 mil a 50 mil", min: 20_000, max: 50_000 },
  mais50: { rotulo: "Acima de R$ 50 mil", min: 50_000, max: Infinity },
} as const;
export type Faixa = keyof typeof FAIXAS;

export const ORDENS = {
  manual: "Ordem do quadro",
  recentes: "Mais recentes",
  valor: "Maior valor",
  antigos: "Mais tempo na etapa",
} as const;
export type Ordem = keyof typeof ORDENS;

export type Visao = "quadro" | "lista";

export type Filtros = {
  busca: string;
  origem: Origem | "sem" | "";
  faixa: Faixa | "";
  parados: boolean;
  ordem: Ordem;
  visao: Visao;
};

/** Lê os filtros da URL, ignorando valores desconhecidos. */
export function lerFiltros(params: URLSearchParams): Filtros {
  const origem = params.get("origem") ?? "";
  const faixa = params.get("faixa") ?? "";
  const ordem = params.get("ordem") ?? "";
  return {
    busca: params.get("q") ?? "",
    origem: origem === "sem" || (ORIGENS as readonly string[]).includes(origem) ? (origem as Filtros["origem"]) : "",
    faixa: faixa in FAIXAS ? (faixa as Faixa) : "",
    parados: params.get("parados") === "1",
    ordem: ordem in ORDENS ? (ordem as Ordem) : "manual",
    visao: params.get("visao") === "lista" ? "lista" : "quadro",
  };
}

export function filtrosAtivos(f: Filtros) {
  return Boolean(f.busca.trim() || f.origem || f.faixa || f.parados);
}

/** Texto sem acento e em minúsculas, para busca tolerante. */
export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function estaParado(n: Negocio) {
  return n.status === "ABERTO" && diasDesde(n.etapaDesde) >= DIAS_ALERTA;
}

/** Filtro feito no cliente: instantâneo, sem nova chamada à API. */
export function filtrar(negocios: Negocio[], f: Filtros) {
  const termos = normalizar(f.busca.trim()).split(/\s+/).filter(Boolean);
  const faixa = f.faixa ? FAIXAS[f.faixa] : null;
  return negocios.filter((n) => {
    if (termos.length) {
      const alvo = normalizar(
        [n.titulo, n.empresa?.nome ?? "", ...(n.contatos ?? []).map((c) => c.contato.nome)].join(" "),
      );
      if (!termos.every((t) => alvo.includes(t))) return false;
    }
    if (f.origem === "sem" ? n.origem !== null : f.origem && n.origem !== f.origem) return false;
    if (faixa) {
      const v = Number(n.valor);
      if (v < faixa.min || v >= faixa.max) return false;
    }
    if (f.parados && !estaParado(n)) return false;
    return true;
  });
}

export function compararRank(a: Negocio, b: Negocio) {
  return a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : a.id < b.id ? -1 : 1;
}

export function ordenar(lista: Negocio[], ordem: Ordem) {
  const copia = [...lista];
  switch (ordem) {
    case "recentes":
      return copia.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case "valor":
      return copia.sort((a, b) => Number(b.valor) - Number(a.valor));
    case "antigos":
      return copia.sort((a, b) => a.etapaDesde.localeCompare(b.etapaDesde));
    default:
      return copia.sort(compararRank);
  }
}

export function ponderado(n: Negocio, etapas: Etapa[]) {
  return valorPonderado(n.valor, etapas.find((e) => e.id === n.etapaId)?.probabilidade ?? null);
}

/** Até duas iniciais (ex.: "Clínica Sorriso" → "CS"). */
export function iniciais(nome: string) {
  const partes = nome
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((p) => p.length > 1 || /\p{N}/u.test(p));
  const letras = (partes.length > 1 ? [partes[0], partes[partes.length - 1]] : partes).map((p) => p[0]);
  return (letras.join("") || nome.slice(0, 2)).toUpperCase();
}

/** Cor estável para o avatar a partir do nome (só tons da paleta categórica). */
const CORES_AVATAR = ["var(--serie-1)", "var(--serie-2)", "var(--serie-3)", "var(--serie-4)", "var(--serie-5)"];
export function corAvatar(nome: string) {
  let h = 0;
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES_AVATAR[h % CORES_AVATAR.length];
}

export function moedaCompacta(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
}
