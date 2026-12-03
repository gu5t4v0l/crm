import type { Metadata } from "next";
import EmpresaDetalhe from "@/components/EmpresaDetalhe";

export const metadata: Metadata = { title: "Empresa" };

export default async function EmpresaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EmpresaDetalhe id={id} />;
}
