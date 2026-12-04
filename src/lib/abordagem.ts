import { chaveNome } from "./normalizar";

// Mensagens de primeira abordagem por WhatsApp. As perguntas feitas antes (histórico de contato, ramo, foco)
// escolhem o modelo e o exemplo; os exemplos usam só trabalhos que a Limaware realmente fez (seção de projetos do site).

export type ModeloAbordagem = "COMPLETA" | "CURTA" | "FOLLOWUP" | "SEGUNDO";
export type Contatado = "NUNCA" | "CONVERSOU" | "SEM_RESPOSTA";
export type Ramo = "BELEZA" | "EVENTOS" | "COMERCIO" | "SERVICOS" | "OUTRO";
export type Foco = "ABERTO" | "SITE" | "SISTEMA" | "APP";

export const MODELOS_ABORDAGEM: { valor: ModeloAbordagem; rotulo: string; dica: string }[] = [
  { valor: "COMPLETA", rotulo: "Primeiro contato", dica: "Apresentação, a ideia em uma frase e a pergunta pelo responsável" },
  { valor: "CURTA", rotulo: "Primeiro contato curto", dica: "Só se apresenta e pergunta pelo responsável" },
  { valor: "SEGUNDO", rotulo: "Segundo contato", dica: "Depois da resposta: a solução, um exemplo e o convite para conversar" },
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
  { valor: "CONVERSOU", rotulo: "Já responderam / já conversamos", dica: "Segundo contato: apresentar a solução e um exemplo" },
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
    return { modelo: "SEGUNDO", motivo: "Segundo contato: a empresa já respondeu, então apresente a solução, ofereça um exemplo e convide para uma conversa." };
  }
  if (r.preferirCurta) {
    return { modelo: "CURTA", motivo: "Primeiro contato, mas você preferiu um texto enxuto." };
  }
  return {
    modelo: "COMPLETA",
    motivo: "Primeiro contato: você se apresenta, cita que tem uma ideia e pergunta quem é o responsável e por onde falar. A solução fica para depois da resposta.",
  };
}

function focoTexto(foco: Foco, empresa: string) {
  if (foco === "SITE") return `Pensei em um site para destacar ainda mais a ${empresa} e facilitar para o cliente chamar direto pelo WhatsApp.`;
  if (foco === "SISTEMA")
    return `Pensei em um sistema sob medida, com painéis, cadastros e relatórios, para deixar a rotina da ${empresa} ainda mais organizada.`;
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

// Trabalhos reais do portfólio. O texto continua a frase "já ..." e é usado no segundo contato, depois da resposta.
const CASOS: Partial<Record<Ramo, string>> = {
  BELEZA:
    "desenvolvemos um sistema de gestão para barbearias, com agenda, financeiro e equipe em várias unidades.",
  EVENTOS:
    "fizemos o site de uma chácara de eventos, com fotos do espaço, acomodações e contato direto pelo WhatsApp.",
  COMERCIO:
    "fizemos um catálogo online em que o cliente escolhe os produtos e o pedido sai direto pelo WhatsApp.",
};

const GANCHO_PADRAO =
  "Fazemos desde um site para destacar ainda mais a empresa até um sistema sob medida, com painéis, cadastros e relatórios, para deixar a rotina ainda mais organizada.";

/** A ideia só entra no primeiro contato se couber em uma frase curta. */
const LIMITE_IDEIA_RESUMO = 120;

const IDEIA_CURTA: Partial<Record<Foco, string>> = {
  SITE: ": um site para destacar ainda mais o negócio e facilitar o contato pelo WhatsApp",
  SISTEMA: ": um sistema sob medida para deixar a rotina ainda mais organizada",
  APP: ": um aplicativo para os clientes",
};

/** Quem escreve. Constantes únicas: a IA e os modelos prontos usam exatamente esta apresentação. */
export const REMETENTE_NOME = "Gustavo";
export const REMETENTE_APRESENTACAO = `${REMETENTE_NOME}, sou desenvolvedor de software e dono da Limaware`;

/** Pergunta final do primeiro contato: apresentar a ideia ao responsável e saber por onde falar. */
export const PERGUNTA_RESPONSAVEL = "Posso falar com o responsável por aqui ou prefere me passar outro contato?";

/** Texto pronto para o WhatsApp. O usuário ainda pode editar antes de enviar. */
export function montarAbordagem(modelo: ModeloAbordagem, d: DadosAbordagem): string {
  const primeiro = d.contato?.trim().split(/\s+/)[0];
  const oi = primeiro ? `Olá, ${primeiro}!` : "Olá!";
  const empresa = d.empresa.trim();

  if (modelo === "CURTA") {
    return `${oi} Aqui é o ${REMETENTE_APRESENTACAO}. Tenho uma ideia para a ${empresa}. ${PERGUNTA_RESPONSAVEL}`;
  }

  // Segundo contato: a empresa já respondeu. Apresenta a solução, oferece um exemplo (sem dizer que já existe um pronto) e convida.
  if (modelo === "SEGUNDO") {
    const propria = limparIdeia(d.ideia);
    const solucao = propria ? `Minha ideia para a ${empresa}:\n${propria}` : (focoTexto(d.foco, empresa) ?? GANCHO_PADRAO);
    const caso = CASOS[d.ramo];
    return [
      `${oi} Obrigado por responder!`,
      solucao,
      caso ? `Para você ter uma referência, já ${caso}` : "",
      `Posso te mostrar um exemplo de como isso ficaria para a ${empresa}? Se fizer sentido, marcamos uma conversa rápida, no horário que for melhor para você. Se não for o momento, sem problema.`,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (modelo === "FOLLOWUP") {
    return `${oi} Retomando a minha mensagem anterior: tenho uma ideia para a ${empresa} e queria apresentá-la ao responsável. Se for com outra pessoa ou por outro contato, é só me avisar. Se não for o momento, não incomodo mais.`;
  }

  // Primeiro contato, o mais enxuto possível: apresentação, a ideia em uma frase e a pergunta pelo responsável.
  // A solução, os exemplos e o diferencial ficam para o segundo contato.
  const propria = limparIdeia(d.ideia);
  const ideia =
    propria && propria.length <= LIMITE_IDEIA_RESUMO
      ? `: ${propria.charAt(0).toLowerCase()}${propria.slice(1).replace(/[.!\s]+$/, "")}`
      : (IDEIA_CURTA[d.foco] ?? "");

  return [
    `${oi} Aqui é o ${REMETENTE_APRESENTACAO}.`,
    `Tenho uma ideia para a ${empresa}${ideia}.`,
    PERGUNTA_RESPONSAVEL,
  ].join("\n\n");
}

/** Link do WhatsApp. O telefone está em E.164 (+55...) e o wa.me quer só os dígitos. */
export function linkWhatsapp(telefone: string | null, texto: string): string | null {
  const digitos = telefone?.replace(/\D/g, "");
  if (!digitos) return null;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`;
}
