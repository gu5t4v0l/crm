import { redirect } from "next/navigation";

/** Endereço antigo do Painel: agora ele é a página inicial. */
export default function MetricasPage() {
  redirect("/");
}
