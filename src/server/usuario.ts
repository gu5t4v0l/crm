import { cookies } from "next/headers";
import { lerSessao, SESSION_COOKIE } from "@/lib/session";

/**
 * E-mail da sessão atual (só para exibição). Lê o cookie assinado com a mesma validação do
 * proxy; nunca expõe o cookie nem segredos. Sem sessão válida (ou env incompleto), devolve null.
 */
export async function emailLogado(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    return lerSessao(cookieStore.get(SESSION_COOKIE)?.value)?.email ?? null;
  } catch {
    return null;
  }
}
