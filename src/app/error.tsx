"use client";

import Link from "next/link";
import { useEffect } from "react";
import EstadoPagina from "@/components/EstadoPagina";
import { IconeRecarregar } from "@/components/icones";

export default function ErroDaPagina({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EstadoPagina
      codigo="ERRO"
      titulo="Algo deu errado por aqui"
      descricao={`Não foi possível carregar esta tela. Tente de novo; se continuar, recarregue a página.${
        error.digest ? ` Código: ${error.digest}` : ""
      }`}
    >
      <button type="button" onClick={() => retry()} className="btn-primary inline-flex min-h-11 items-center gap-2">
        <IconeRecarregar tamanho={16} />
        Tentar de novo
      </button>
      <Link href="/" className="btn-ghost inline-flex min-h-11 items-center">
        Ir para o Painel
      </Link>
    </EstadoPagina>
  );
}
