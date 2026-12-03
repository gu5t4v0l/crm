import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import NavBar from "@/components/NavBar";
import Rodape from "@/components/Rodape";
import { BASE_PATH } from "@/lib/basePath";
import { emailLogado } from "@/server/usuario";
import pkg from "../../package.json";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRICAO = "CRM da Limaware: funil de negócios, empresas, contatos e painel de vendas.";

export const metadata: Metadata = {
  title: { template: "%s · CRM Limaware", default: "CRM Limaware" },
  description: DESCRICAO,
  applicationName: "CRM Limaware",
  // URLs em metadata não recebem o basePath automaticamente: prefixo manual. Navy no tema claro, tiffany no escuro.
  icons: {
    icon: [
      { url: `${BASE_PATH}/brand/favicon-escuro-192.png`, type: "image/png", sizes: "192x192", media: "(prefers-color-scheme: light)" },
      { url: `${BASE_PATH}/brand/favicon-tiffany-192.png`, type: "image/png", sizes: "192x192", media: "(prefers-color-scheme: dark)" },
    ],
    apple: [{ url: `${BASE_PATH}/brand/apple-icon-180.png`, type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "CRM Limaware",
    title: "CRM Limaware",
    description: DESCRICAO,
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0e2433" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const email = await emailLogado();
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <NavBar email={email} />
        <div id="conteudo" className="flex flex-1 flex-col">
          {children}
        </div>
        <Rodape versao={pkg.version} />
      </body>
    </html>
  );
}
