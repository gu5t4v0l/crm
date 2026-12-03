import { NextResponse } from "next/server";
import { metricasDoPipeline, PERIODOS, type Periodo } from "@/server/metricas";
import { rota } from "@/server/rota";

export const GET = rota(async (request) => {
  const params = request.nextUrl.searchParams;
  const pipelineId = params.get("pipelineId") || undefined;
  // ?periodo=7|30|90 (dias). Ausente ou "tudo" = todo o histórico (comportamento original).
  const periodo = Number(params.get("periodo"));
  const periodoDias = (PERIODOS as readonly number[]).includes(periodo) ? (periodo as Periodo) : null;
  return NextResponse.json(await metricasDoPipeline(pipelineId, periodoDias));
});
