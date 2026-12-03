import type { Metadata } from "next";
import { Suspense } from "react";
import NegociosView from "@/components/negocios/NegociosView";

export const metadata: Metadata = { title: "Negócios" };

export default function NegociosPage() {
  // Suspense: a tela lê filtros e deep links (?pipeline=&etapa=&negocio=) da URL.
  return (
    <Suspense>
      <NegociosView />
    </Suspense>
  );
}
