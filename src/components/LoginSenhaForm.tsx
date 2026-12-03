"use client";

import { FormEvent, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/basePath";

export default function LoginSenhaForm() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const erroId = useId();

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setCarregando(true);
    setErro(null);

    const res = await fetch(api("/api/auth/senha"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: senha }),
    });

    setCarregando(false);
    if (!res.ok) {
      setErro("Senha incorreta.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="mt-6 text-left">
      <label className="block text-sm font-medium text-white/85">
        Senha
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? erroId : undefined}
          className="mt-1 min-h-11 w-full rounded-lg border border-white/15 bg-white/5 px-3 text-sm text-white outline-none transition focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/40 aria-[invalid=true]:border-red-400"
        />
      </label>
      {erro && (
        <p id={erroId} role="alert" className="mt-2 text-sm text-red-300">
          {erro}
        </p>
      )}
      <button
        type="submit"
        disabled={carregando}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-teal px-4 text-sm font-semibold text-brand-navy transition hover:brightness-105 disabled:opacity-60"
      >
        {carregando ? (
          <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-brand-navy/30 border-t-brand-navy" />
        ) : null}
        {carregando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
