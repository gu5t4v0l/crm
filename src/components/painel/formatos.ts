/** Moeda sem centavos para números grandes de KPI (R$ 12.345). */
export function moedaKpi(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

/** Moeda compacta para eixos e rótulos curtos (R$ 1,2 mil). */
export function moedaCurta(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 1,
  });
}

export function porcentagem(valor: number, casas = 0) {
  return `${valor.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
}

export function plural(n: number, um: string, varios: string) {
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
}

const MES_CURTO = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit", timeZone: "America/Sao_Paulo" });
const DIA_MES = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
const DATA_LONGA = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });

/** Rótulo do eixo para o início de um ponto da série. */
export function rotuloPonto(iso: string, granularidade: "dia" | "semana" | "mes") {
  const d = new Date(iso);
  return granularidade === "mes" ? MES_CURTO.format(d).replace(". de ", "/").replace(".", "") : DIA_MES.format(d);
}

/** Rótulo completo para o tooltip. */
export function rotuloPeriodoPonto(inicio: string, fim: string, granularidade: "dia" | "semana" | "mes") {
  const a = new Date(inicio);
  const b = new Date(new Date(fim).getTime() - 1);
  if (granularidade === "dia") return DATA_LONGA.format(a);
  if (granularidade === "semana") return `${DIA_MES.format(a)} a ${DIA_MES.format(b)}`;
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(a);
}
