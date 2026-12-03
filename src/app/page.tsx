import type { Metadata } from "next";
import PainelView from "@/components/painel/PainelView";

// O template do layout não se aplica a uma página do mesmo segmento (raiz), por isso o título absoluto.
export const metadata: Metadata = { title: { absolute: "Painel · CRM Limaware" } };

/** Página inicial: o Painel (é para cá que o login redireciona). */
export default function PainelPage() {
  return <PainelView />;
}
