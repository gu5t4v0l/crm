import { NextRequest, NextResponse } from "next/server";
import { cookieBase, criarSessao, emailPermitido, senhaConfere, SESSION_COOKIE } from "@/lib/session";

/** Login por senha única (APP_PASSWORD), no mesmo modelo do dashboard-financeiro. */
export async function POST(request: NextRequest) {
  const { password } = await request.json().catch(() => ({ password: "" }));

  if (typeof password !== "string" || !senhaConfere(password)) {
    return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
  }

  const sessao = criarSessao(emailPermitido());
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, sessao.valor, { ...cookieBase, maxAge: sessao.maxAge });
  return response;
}
