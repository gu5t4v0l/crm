import type { Metadata } from "next";
import Link from "next/link";
import EstadoPagina from "@/components/EstadoPagina";
import { IconeVoltar } from "@/components/icones";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <EstadoPagina
      codigo="404"
      titulo="Esta página não existe"
      descricao="O endereço pode ter mudado ou o item foi arquivado. Volte para o Painel e continue de onde parou."
    >
      <Link href="/" className="btn-primary inline-flex min-h-11 items-center gap-2">
        <IconeVoltar tamanho={16} />
        Ir para o Painel
      </Link>
      <Link href="/negocios" className="btn-ghost inline-flex min-h-11 items-center">
        Abrir Negócios
      </Link>
    </EstadoPagina>
  );
}
