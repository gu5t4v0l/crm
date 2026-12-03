import type { Metadata } from "next";
import ImportarCsv from "@/components/ImportarCsv";

export const metadata: Metadata = { title: "Importar" };

export default function ImportarPage() {
  return <ImportarCsv />;
}
