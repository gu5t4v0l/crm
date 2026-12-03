import { normalizeHeader } from "@/lib/csv";

/**
 * Cabeçalhos aceitos no CSV de importação → campo de destino.
 * Sem dependência de servidor: o importador e a prévia da tela usam o mesmo mapa.
 */
const COLUNAS: Record<string, string> = {
  nome: "nome",
  lead: "nome",
  razaosocial: "nome",
  // Export do Google Maps (ex.: Local Falcon / scrapers em TSV)
  nameoftheentry: "nome",
  category: "segmento",
  address: "endereco",
  telephonenumber: "telefone",
  websitelink: "site",
  source: "origem",
  empresa: "empresa",
  companhia: "empresa",
  organizacao: "empresa",
  segmento: "segmento",
  categoria: "segmento",
  ramo: "segmento",
  // Pessoa na empresa. "responsável" e "contato" são colunas separadas e as duas viram contatos.
  responsavel: "responsavel",
  nomeresponsavel: "responsavel",
  decisor: "responsavel",
  proprietario: "responsavel",
  dono: "responsavel",
  socio: "responsavel",
  contato: "contato",
  nomecontato: "contato",
  pessoa: "contato",
  cargo: "cargo",
  email: "email",
  emails: "email",
  // Telefone fixo/comercial da empresa.
  telefone: "telefone",
  fone: "telefone",
  tel: "telefone",
  fixo: "telefone",
  // Celular/WhatsApp: vai para o responsável (e para a empresa se ela não tiver telefone).
  celular: "celular",
  cel: "celular",
  whatsapp: "celular",
  whats: "celular",
  zap: "celular",
  wpp: "celular",
  movel: "celular",
  mobile: "celular",
  site: "site",
  website: "site",
  instagram: "instagram",
  insta: "instagram",
  ig: "instagram",
  perfilinstagram: "instagram",
  linkinstagram: "instagram",
  cnpj: "cnpj",
  endereco: "endereco",
  cidade: "cidade",
  uf: "uf",
  estado: "uf",
  origem: "origem",
  fonte: "origem",
  canal: "origem",
  valor: "valor",
  ticket: "valor",
  valorestimado: "valor",
  estagio: "etapa",
  etapa: "etapa",
  status: "etapa",
  observacao: "observacao",
  observacoes: "observacao",
  notas: "observacao",
};

/** Nome amigável de cada destino, para a prévia. */
export const ROTULO_CAMPO: Record<string, string> = {
  nome: "Nome",
  empresa: "Empresa",
  segmento: "Segmento",
  responsavel: "Responsável",
  contato: "Contato",
  cargo: "Cargo",
  email: "E-mail",
  telefone: "Telefone",
  celular: "Celular",
  site: "Site",
  instagram: "Instagram",
  cnpj: "CNPJ",
  endereco: "Endereço",
  cidade: "Cidade",
  uf: "UF",
  origem: "Origem",
  valor: "Valor",
  etapa: "Etapa",
  observacao: "Observação",
};

/** Cabeçalho exato; se não achar, reconhece variações como "Instagram (perfil)" ou "Celular / WhatsApp". */
export function mapearColuna(cabecalho: string): string | null {
  const chave = normalizeHeader(cabecalho);
  if (!chave) return null;
  const exato = COLUNAS[chave];
  if (exato) return exato;
  if (chave.includes("instagram")) return "instagram";
  if (chave.includes("whats") || chave.includes("celular")) return "celular";
  // Dado específico antes de "responsável": "E-mail do responsável" é e-mail, não o nome.
  if (chave.includes("email")) return "email";
  if (chave.includes("telefone")) return "telefone";
  if (chave.includes("responsavel")) return "responsavel";
  return null;
}
