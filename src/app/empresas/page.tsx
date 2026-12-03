import type { Metadata } from "next";
import EmpresasView from "@/components/EmpresasView";

export const metadata: Metadata = { title: "Empresas" };

export default function EmpresasPage() {
  return <EmpresasView />;
}
