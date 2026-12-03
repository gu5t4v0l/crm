"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/basePath";

export default function LoginSenhaForm() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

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
      <label className="block text-sm font-medium">
        Senha
        <input
          type="password"
          autoFocus
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className="mt-1 w-full rounded-lg border border-surface-border bg-transparent px-3 py-2 text-sm outline-none focus:border-brand-teal"
        />
      </label>
      {erro && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{erro}</p>}
      <button
        type="submit"
        disabled={carregando}
        className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-brand-teal px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
      >
        {carregando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
