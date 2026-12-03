import { SeloLimaware } from "./Marca";

/** Tela cheia amigável para 404 e erros, com a marca. */
export default function EstadoPagina({
  codigo,
  titulo,
  descricao,
  children,
}: {
  codigo: string;
  titulo: string;
  descricao: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="surgir flex max-w-md flex-col items-center text-center">
        <SeloLimaware tamanho={56} />
        <p className="mt-6 font-mono text-sm font-semibold tracking-widest text-brand-teal-ink">{codigo}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{titulo}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{descricao}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </main>
  );
}
