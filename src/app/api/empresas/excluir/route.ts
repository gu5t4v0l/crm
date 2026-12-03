import { NextResponse } from "next/server";
import { erroValidacao } from "@/server/erros";
import { excluirEmpresas } from "@/server/empresas";
import { lerJson, rota } from "@/server/rota";

/** `{ ids: string[] }` — exclusão definitiva em lote. Empresas com negócio aberto ficam de fora e voltam em `bloqueadas`. */
export const POST = rota(async (request) => {
  const body = await lerJson(request);
  if (!Array.isArray(body.ids) || !body.ids.every((id) => typeof id === "string" && id)) {
    throw erroValidacao("Envie a lista de ids");
  }
  return NextResponse.json(await excluirEmpresas(body.ids as string[]));
});
