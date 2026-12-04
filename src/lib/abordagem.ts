import { chaveNome } from "./normalizar";

// Mensagens de primeira abordagem por WhatsApp. As perguntas feitas antes (histórico de contato, ramo, foco)
// escolhem o modelo e o exemplo; os exemplos usam só trabalhos que a Limaware realmente fez (seção de projetos do site).

export type ModeloAbordagem = "COMPLETA" | "CURTA" | "FOLLOWUP";
export type Contatado = "NUNCA" | "CONVERSOU" | "SEM_RESPOSTA";
export type Ramo = "BELEZA" | "EVENTOS" | "COMERCIO" | "SERVICOS" | "OUTRO";
export type Foco = "ABERTO" | "SITE" | "SISTEMA" | "APP";

export const MODELOS_ABORDAGEM: { valor: ModeloAbordagem; rotulo: string; dica: string }[] = [
  { valor: "COMPLETA", rotulo: "Apresentar a ideia", dica: "Primeiro contato, com um exemplo do segmento" },
  { valor: "CURTA", rotulo: "Curta", dica: "Direta, para quem não gosta de texto longo" },
  { valor: "FOLLOWUP", rotulo: "Retomar contato", dica: "Quando não houve resposta" },
];

export const RAMOS: { valor: Ramo; rotulo: string }[] = [
  { valor: "BELEZA", rotulo: "Barbearia, salão e beleza" },
  { valor: "EVENTOS", rotulo: "Eventos, chácara e hospedagem" },
  { valor: "COMERCIO", rotulo: "Loja, distribuidora e comércio" },
  { valor: "SERVICOS", rotulo: "Escritório e serviços (contábil, clínica…)" },
  { valor: "OUTRO", rotulo: "Outro" },
];

export const FOCOS: { valor: Foco; rotulo: string; dica: string }[] = [
  { valor: "ABERTO", rotulo: "Deixar em aberto", dica: "Apresenta a Limaware e o exemplo do ramo" },
  { valor: "SITE", rotulo: "Site", dica: "A empresa precisa se apresentar melhor online" },
  { valor: "SISTEMA", rotulo: "Sistema sob medida", dica: "Tirar a rotina das planilhas e do manual" },
  { valor: "APP", rotulo: "Aplicativo", dica: "Uma primeira versão enxuta para testar" },
];

export const CONTATADO_OPCOES: { valor: Contatado; rotulo: string; dica: string }[] = [
  { valor: "NUNCA", rotulo: "Nunca falamos", dica: "Primeiro contato frio" },
  { valor: "CONVERSOU", rotulo: "Já conversamos", dica: "Indicação, ligação, Instagram, pessoalmente" },
  { valor: "SEM_RESPOSTA", rotulo: "Mandei e não responderam", dica: "Retomar uma mensagem anterior" },
];

/** Como você conheceu a experiência da empresa: limita o nível de confiança que a IA pode declarar. */
export type Evidencia = "USEI" | "PUBLICO" | "NENHUMA";
export type NivelConfianca = "ALTO" | "MEDIO" | "BAIXO";

export const EVIDENCIAS: { valor: Evidencia; rotulo: string; dica: string }[] = [
  { valor: "USEI", rotulo: "Usei o site, app ou catálogo", dica: "Você navegou e viu algo de perto (confiança alta)" },
  { valor: "PUBLICO", rotulo: "Vi só informações públicas", dica: "Instagram, Google, anúncios (confiança média)" },
  { valor: "NENHUMA", rotulo: "Ainda não analisei", dica: "A mensagem será exploratória (confiança baixa)" },
];

export const NIVEL_ROTULO: Record<NivelConfianca, string> = { ALTO: "Alto", MEDIO: "Médio", BAIXO: "Baixo" };

export const LIMITE_OBSERVACAO = 600;

/** Palpite do ramo a partir do texto livre do segmento. */
export function ramoDeSegmento(segmento: string | null | undefined): Ramo {
  const chave = segmento ? chaveNome(segmento) : "";
  if (/barbear|barbeiro|salao|beleza|estetica|cabeleir|manicure/.test(chave)) return "BELEZA";
  if (/chacara|evento|locacao|hotel|pousada|buffet|espaco|hospedagem|festa/.test(chave)) return "EVENTOS";
  if (/perfum|loja|comercio|varejo|distribuidora|moda|cosmetic|bebida|atacado|revenda|mercado|adega/.test(chave)) return "COMERCIO";
  if (/contab|advoc|escritorio|consultor|clinica|odonto|medic|imobili|engenh|arquitet|seguro/.test(chave)) return "SERVICOS";
  return "OUTRO";
}

export type RespostasAbordagem = {
  contatado: Contatado;
  /** Só importa no primeiro contato: quem prefere texto enxuto recebe a versão curta. */
  preferirCurta: boolean;
};

/** Modelo recomendado pelas respostas, com o motivo para mostrar ao usuário. */
export function recomendarModelo(r: RespostasAbordagem): { modelo: ModeloAbordagem; motivo: string } {
  if (r.contatado === "SEM_RESPOSTA") {
    return { modelo: "FOLLOWUP", motivo: "Você já mandou uma mensagem. Retome uma vez, avisando que não vai insistir." };
  }
  if (r.contatado === "CONVERSOU") {
    return { modelo: "CURTA", motivo: "Vocês já se falaram, então não precisa se apresentar de novo: vá direto ao ponto." };
  }
  if (r.preferirCurta) {
    return { modelo: "CURTA", motivo: "Primeiro contato, mas você preferiu um texto enxuto." };
  }
  return {
    modelo: "COMPLETA",
    motivo: "Primeiro contato: vale se apresentar e mostrar um exemplo parecido para a pessoa entender por que você escreveu.",
  };
}

// Trabalhos reais do portfólio. O texto continua a frase "já ..." e é usado sozinho ou depois de "Por exemplo, já ...".
const CASOS: Partial<Record<Ramo, string>> = {
  BELEZA:
    "desenvolvemos um sistema de gestão para barbearias, com agenda, financeiro e equipe em várias unidades, para sair do caderno e das planilhas.",
  EVENTOS:
    "fizemos o site de uma chácara de eventos, com fotos do espaço, acomodações e contato direto pelo WhatsApp, sem intermediário.",
  COMERCIO:
    "fizemos um catálogo online em que o cliente escolhe os produtos e o pedido sai direto pelo WhatsApp, sem complicação.",
};

const GANCHO_PADRAO =
  "Fazemos desde um site que apresenta bem a empresa até um sistema sob medida, com painéis, cadastros e relatórios, que tira a rotina das planilhas e dos processos manuais.";

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function focoTexto(foco: Foco, empresa: string) {
  if (foco === "SITE") return `Pensei em um site que apresente bem a ${empresa} e facilite para o cliente chamar direto pelo WhatsApp.`;
  if (foco === "SISTEMA")
    return `Pensei em um sistema sob medida, com painéis, cadastros e relatórios, para tirar a rotina da ${empresa} das planilhas e dos processos manuais.`;
  if (foco === "APP")
    return `Pensei em um aplicativo para a ${empresa}, começando por uma primeira versão enxuta para testar com usuários reais.`;
  return null;
}

export type DadosAbordagem = {
  empresa: string;
  /** Nome de quem vai receber; só o primeiro nome entra na saudação. */
  contato: string | null;
  ramo: Ramo;
  foco: Foco;
  /** Escopo e ideia de solução escritos por você; quando existe, substitui o foco genérico. */
  ideia?: string;
};

export const LIMITE_IDEIA = 1000;
/** Na versão curta a ideia só entra se couber em poucas linhas. */
export const LIMITE_IDEIA_CURTA = 240;

const limparIdeia = (t: string | undefined) =>
  (t ?? "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, LIMITE_IDEIA);

/** Texto pronto para o WhatsApp. O usuário ainda pode editar antes de enviar. */
export function montarAbordagem(modelo: ModeloAbordagem, d: DadosAbordagem): string {
  const primeiro = d.contato?.trim().split(/\s+/)[0];
  const oi = primeiro ? `Olá, ${primeiro}!` : "Olá!";
  const empresa = d.empresa.trim();

  if (modelo === "CURTA") {
    const propria = limparIdeia(d.ideia);
    const ideia =
      propria && propria.length <= LIMITE_IDEIA_CURTA ? `Minha ideia: ${propria}` : focoTexto(d.foco, empresa);
    return `${oi} Aqui é da Limaware, uma software house de sites, apps e sistemas sob medida. ${ideia ?? ""}${ideia ? " " : ""}Posso te mostrar em poucos minutos como poderíamos ajudar a ${empresa}?`;
  }

  if (modelo === "FOLLOWUP") {
    return `${oi} Passando só para retomar a minha mensagem anterior: a Limaware faz sites, apps e sistemas sob medida e acredito que pode ajudar a ${empresa}. Se fizer sentido, te mostro um exemplo em poucos minutos. Se não for o momento, é só me avisar que não incomodo mais.`;
  }

  const caso = CASOS[d.ramo];
  const propria = limparIdeia(d.ideia);
  const ideia = focoTexto(d.foco, empresa);
  // A ideia escrita por você vem primeiro, nas suas palavras, e o exemplo do ramo serve de referência.
  // Sem ela, vale o foco escolhido; em aberto, o exemplo (ou o texto genérico) é o gancho.
  const meio = propria
    ? caso
      ? `Minha ideia para a ${empresa}:
${propria}

Para você ter uma referência, já ${caso}`
      : `Minha ideia para a ${empresa}:
${propria}`
    : ideia
      ? caso
        ? `${ideia} Por exemplo, já ${caso}`
        : ideia
      : caso
      ? maiuscula(`já ${caso}`)
      : GANCHO_PADRAO;

  return [
    `${oi} Tudo bem?`,
    `Aqui é da Limaware, uma software house que faz sites, aplicativos e sistemas sob medida para empresas. Conheci a ${empresa} e acho que podemos ajudar.`,
    meio,
    "Trabalhamos com escopo e prazo combinados por escrito antes de começar, e você fala direto com quem desenvolve.",
    `Posso te mostrar rapidinho como isso funcionaria para a ${empresa}? Se não for o momento, sem problema, é só me avisar.`,
  ].join("\n\n");
}

/** Link do WhatsApp. O telefone está em E.164 (+55...) e o wa.me quer só os dígitos. */
export function linkWhatsapp(telefone: string | null, texto: string): string | null {
  const digitos = telefone?.replace(/\D/g, "");
  if (!digitos) return null;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`;
}
