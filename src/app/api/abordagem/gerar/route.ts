import { NextResponse } from "next/server";
import { FOCOS, LIMITE_IDEIA, LIMITE_OBSERVACAO, type Contatado, type Evidencia } from "@/lib/abordagem";
import { erroValidacao } from "@/server/erros";
import { gerarAbordagem } from "@/server/geminiAbordagem";
import { lerJson, rota } from "@/server/rota";

const CONTATADOS: Contatado[] = ["NUNCA", "CONVERSOU", "SEM_RESPOSTA"];
const EVIDENCIAS: Evidencia[] = ["USEI", "PUBLICO", "NENHUMA"];

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** A IA analisa as respostas do usuário e escreve a mensagem de abordagem. Só o servidor conhece a chave. */
export const POST = rota(async (request) => {
  const body = await lerJson(request);
  const empresa = texto(body.empresa, 200);
  if (!empresa) throw erroValidacao("Empresa não informada.");

  const contatado = CONTATADOS.find((c) => c === body.contatado);
  const evidencia = EVIDENCIAS.find((e) => e === body.evidencia);
  if (!contatado) throw erroValidacao("Informe se já houve contato com a empresa.");
  if (!evidencia) throw erroValidacao("Informe como você conheceu a empresa.");

  const ideia = texto(body.ideia, LIMITE_IDEIA + 1);
  const observacao = texto(body.observacao, LIMITE_OBSERVACAO + 1);
  if (ideia.length > LIMITE_IDEIA) throw erroValidacao(`A ideia pode ter até ${LIMITE_IDEIA} caracteres.`);
  if (observacao.length > LIMITE_OBSERVACAO) throw erroValidacao(`As observações podem ter até ${LIMITE_OBSERVACAO} caracteres.`);

  const foco = FOCOS.find((f) => f.valor === body.foco) ?? FOCOS[0];

  const resultado = await gerarAbordagem({
    empresa,
    segmento: texto(body.segmento, 120) || null,
    ramo: texto(body.ramo, 80) || "não informado",
    contato: texto(body.contato, 80) || null,
    contatado,
    curta: body.curta === true,
    foco: foco.valor === "ABERTO" ? "Deixar em aberto (apresentar a Limaware e uma ideia para o segmento)" : foco.rotulo,
    evidencia,
    observacao,
    ideia,
  });
  return NextResponse.json(resultado);
});
