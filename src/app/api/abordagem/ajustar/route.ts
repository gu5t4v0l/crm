import { NextResponse } from "next/server";
import { ajustarTexto, LIMITE_PEDIDO, LIMITE_TEXTO } from "@/server/geminiAbordagem";
import { erroValidacao } from "@/server/erros";
import { lerJson, rota } from "@/server/rota";

/** Pede à IA um ajuste no texto de abordagem (mensagem ou ideia). Só o servidor conhece a chave. */
export const POST = rota(async (request) => {
  const body = await lerJson(request);
  const texto = typeof body.texto === "string" ? body.texto.trim() : "";
  const pedido = typeof body.pedido === "string" ? body.pedido.trim() : "";
  const empresa = typeof body.empresa === "string" ? body.empresa.trim().slice(0, 200) : "";
  const alvo = body.alvo === "ideia" ? "ideia" : "mensagem";

  if (!texto) throw erroValidacao("Escreva o texto antes de pedir o ajuste.");
  if (texto.length > LIMITE_TEXTO) throw erroValidacao("Texto longo demais para ajustar.");
  if (pedido.length > LIMITE_PEDIDO) throw erroValidacao(`O pedido pode ter até ${LIMITE_PEDIDO} caracteres.`);
  if (!empresa) throw erroValidacao("Empresa não informada.");

  const ajustado = await ajustarTexto({
    alvo,
    texto,
    pedido,
    empresa,
    ramo: typeof body.ramo === "string" ? body.ramo.slice(0, 80) : "não informado",
    contato: typeof body.contato === "string" && body.contato.trim() ? body.contato.trim().slice(0, 80) : null,
  });
  return NextResponse.json({ texto: ajustado });
});
