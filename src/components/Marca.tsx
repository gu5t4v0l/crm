import Image from "next/image";
import { BASE_PATH } from "@/lib/basePath";

/**
 * Logo Limaware com a versão certa para o tema: texto navy no claro, branco no escuro.
 * `sempreEscuro` força a versão clara do texto (para fundos navy, como o login).
 */
export function LogoLimaware({ altura = 24, sempreEscuro = false }: { altura?: number; sempreEscuro?: boolean }) {
  const largura = Math.round((altura * 720) / 117);
  const props = { width: largura, height: altura, priority: true } as const;
  if (sempreEscuro) {
    return <Image src={`${BASE_PATH}/brand/logo-limaware-escuro.png`} alt="Limaware" {...props} />;
  }
  return (
    <>
      <Image src={`${BASE_PATH}/brand/logo-limaware-claro.png`} alt="Limaware" {...props} className="dark:hidden" />
      <Image src={`${BASE_PATH}/brand/logo-limaware-escuro.png`} alt="Limaware" {...props} className="hidden dark:block" />
    </>
  );
}

/** Selo "LW." quadrado (favicon da marca). */
export function SeloLimaware({ tamanho = 40, variante = "tiffany" }: { tamanho?: number; variante?: "tiffany" | "escuro" }) {
  return (
    <Image
      src={`${BASE_PATH}/brand/favicon-${variante}-192.png`}
      width={tamanho}
      height={tamanho}
      alt=""
      aria-hidden="true"
    />
  );
}
