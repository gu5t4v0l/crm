import type { Metadata } from "next";
import { api } from "@/lib/basePath";
import LoginSenhaForm from "@/components/LoginSenhaForm";
import { LogoLimaware } from "@/components/Marca";
import { ENV_GOOGLE, envFaltando, loginDevDisponivel } from "@/lib/env";
import { loginSenhaDisponivel } from "@/lib/session";

export const metadata: Metadata = { title: "Entrar" };

const ERROS: Record<string, string> = {
  negado: "Login cancelado no Google.",
  estado: "A sessão de login expirou. Tente de novo.",
  email: "Esta conta Google não tem acesso a este CRM.",
  falha: "Não foi possível concluir o login. Tente de novo.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const mensagem = erro ? (ERROS[erro] ?? ERROS.falha) : null;
  const googleFaltando = envFaltando(ENV_GOOGLE);
  const dev = loginDevDisponivel();
  const senha = loginSenhaDisponivel();

  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-brand-navy px-4 py-16 text-white">
      {/* Brilho sutil da cor da marca ao fundo (decorativo). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[40rem] -translate-x-1/2 rounded-full bg-[#0abab5] opacity-[0.12] blur-3xl"
      />
      <div className="surgir relative w-full max-w-sm rounded-2xl border border-white/10 bg-brand-navy-light p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <LogoLimaware altura={30} sempreEscuro />
          <span className="mt-3 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80">
            CRM
          </span>
          <h1 className="mt-5 text-lg font-semibold">Bem-vindo de volta</h1>
          <p className="mt-1 text-sm text-white/70">
            {senha
              ? "Entre com a senha de acesso."
              : "Entre com sua conta Google. O acesso à agenda é usado para sincronizar compromissos."}
          </p>
        </div>

        {mensagem && (
          <p role="alert" className="mt-6 rounded-lg border border-red-400/30 bg-red-500/15 px-3 py-2 text-sm text-red-200">
            {mensagem}
          </p>
        )}

        {senha && <LoginSenhaForm />}

        {googleFaltando.length ? (
          senha ? null : (
            <p className="mt-6 rounded-lg bg-amber-400/15 px-3 py-2 text-left text-sm text-amber-100">
              Login não configurado. Defina <code>APP_PASSWORD</code> no <code>.env</code> (ou, para Google, falta:{" "}
              {googleFaltando.join(", ")}).
            </p>
          )
        ) : (
          <>
            {senha ? (
              <div className="mt-5 flex items-center gap-3 text-xs text-white/50" aria-hidden="true">
                <span className="h-px flex-1 bg-white/10" />
                ou
                <span className="h-px flex-1 bg-white/10" />
              </div>
            ) : null}
            {/* <a> e não <Link>: é um redirect de servidor para o Google, não uma navegação do app. */}
            <a
              href={api("/api/auth/google")}
              className={`${
                senha
                  ? "mt-4 border border-white/15 bg-white/5 text-white hover:bg-white/10"
                  : "mt-6 bg-brand-teal text-brand-navy hover:brightness-105"
              } inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.7 3.72 14.56 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.98 0-.6-.07-1.06-.15-1.52z" />
              </svg>
              Entrar com Google
            </a>
          </>
        )}

        {dev ? (
          <form action={api("/api/auth/dev")} method="post" className="mt-3">
            <button
              type="submit"
              className="min-h-11 w-full rounded-lg border border-dashed border-white/20 px-4 text-sm text-white/80 transition hover:bg-white/5"
            >
              Entrar sem Google (só em desenvolvimento)
            </button>
          </form>
        ) : null}
      </div>
      <p className="absolute bottom-4 left-0 right-0 text-center text-xs text-white/40">CRM Limaware</p>
    </main>
  );
}
