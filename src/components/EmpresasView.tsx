"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { chamar, mensagemDeErro } from "@/lib/cliente";
import {
  COR_STATUS,
  ORIGEM_LABEL,
  STATUS_EMPRESA,
  STATUS_EMPRESA_LABEL,
  type Empresa,
  type StatusEmpresa,
} from "@/lib/empresas";
import AbordarModal from "./AbordarModal";
import EmpresaFormModal from "./EmpresaFormModal";
import ExcluirEmpresasModal, { type ResultadoExclusao } from "./ExcluirEmpresasModal";
import { IconeEmpresa } from "./icones";
import { Erro, Esqueleto, EstadoVazio, Pilula } from "./ui";

type Filtro = StatusEmpresa | "TODAS" | "ARQUIVADAS";

export default function EmpresasView() {
  const router = useRouter();
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [filtro, setFiltro] = useState<Filtro>("TODAS");
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [novaAberta, setNovaAberta] = useState(false);
  const [abordando, setAbordando] = useState<Empresa | null>(null);
  const [selecionadas, setSelecionadas] = useState<Set<string>>(new Set());
  const [excluindo, setExcluindo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      const params = new URLSearchParams();
      if (buscaAplicada) params.set("busca", buscaAplicada);
      if (filtro === "ARQUIVADAS") params.set("arquivadas", "1");
      else if (filtro !== "TODAS") params.set("status", filtro);
      try {
        const dados = await chamar<Empresa[]>(`/api/empresas?${params}`);
        if (!cancelado) {
          setEmpresas(dados);
          setErro(null);
        }
      } catch (e) {
        if (!cancelado) setErro(mensagemDeErro(e));
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    carregar();
    return () => {
      cancelado = true;
    };
  }, [filtro, buscaAplicada, versao]);

  const filtros: Filtro[] = ["TODAS", ...STATUS_EMPRESA, "ARQUIVADAS"];

  // A seleção só vale para o que está na tela: quem saiu da lista (outro filtro/busca) deixa de contar.
  const marcadas = empresas.filter((e) => selecionadas.has(e.id));
  const todasMarcadas = empresas.length > 0 && marcadas.length === empresas.length;

  function alternar(id: string) {
    setSelecionadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  function alternarTodas() {
    setSelecionadas(todasMarcadas ? new Set() : new Set(empresas.map((e) => e.id)));
  }

  function aoExcluir(r: ResultadoExclusao) {
    setExcluindo(false);
    setSelecionadas(new Set());
    const partes = [`${r.excluidas} empresa${r.excluidas === 1 ? " excluída" : "s excluídas"}`];
    if (r.contatos) partes.push(`${r.contatos} contato${r.contatos === 1 ? "" : "s"}`);
    if (r.negocios) partes.push(`${r.negocios} negócio${r.negocios === 1 ? "" : "s"}`);
    let texto = partes.join(" · ");
    if (r.bloqueadas.length) {
      texto += `. Não excluídas por terem negócio aberto: ${r.bloqueadas.map((b) => b.nome).join(", ")}`;
    }
    setAviso(texto);
    setCarregando(true);
    setVersao((v) => v + 1);
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Empresas</h1>
          <p className="text-sm opacity-70">
            {empresas.length} empresa{empresas.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setCarregando(true);
              setBuscaAplicada(busca.trim());
            }}
            className="flex items-center gap-2"
          >
            <input
              className="input w-64"
              placeholder="Nome, segmento, cidade, telefone, contato…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <button type="submit" className="btn-ghost">
              Buscar
            </button>
          </form>
          <button type="button" className="btn-primary" onClick={() => setNovaAberta(true)}>
            + Nova empresa
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {filtros.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => {
              setCarregando(true);
              setFiltro(f);
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${filtro === f ? "bg-brand-teal-soft text-brand-teal" : "border border-surface-border opacity-80 hover:opacity-100"
              }`}
          >
            {f === "TODAS" ? "Todas ativas" : f === "ARQUIVADAS" ? "Arquivadas" : STATUS_EMPRESA_LABEL[f]}
          </button>
        ))}
      </div>

      <Erro>{erro}</Erro>
      {aviso ? (
        <p role="status" className="mt-3 flex items-start justify-between gap-3 rounded-lg bg-brand-teal-soft px-3 py-2 text-sm">
          <span>{aviso}</span>
          <button type="button" className="shrink-0 opacity-70 hover:opacity-100" onClick={() => setAviso(null)} aria-label="Fechar aviso">
            ✕
          </button>
        </p>
      ) : null}

      {marcadas.length ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm">
          <span className="font-medium">
            {marcadas.length} selecionada{marcadas.length === 1 ? "" : "s"}
          </span>
          <button type="button" className="btn-ghost py-1" onClick={() => setSelecionadas(new Set())}>
            Limpar seleção
          </button>
          <button
            type="button"
            className="rounded-lg bg-red-600 px-3 py-1 text-sm font-semibold text-white hover:bg-red-700"
            onClick={() => setExcluindo(true)}
          >
            Excluir…
          </button>
        </div>
      ) : null}

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide opacity-60">
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={todasMarcadas}
                  ref={(el) => {
                    if (el) el.indeterminate = marcadas.length > 0 && !todasMarcadas;
                  }}
                  onChange={alternarTodas}
                  disabled={!empresas.length}
                  aria-label="Selecionar todas as empresas da lista"
                />
              </th>
              <th className="px-4 py-3">Empresa</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Contato principal</th>
              <th className="px-4 py-3">Cidade</th>
              <th className="px-4 py-3">Origem</th>
              <th className="px-4 py-3">Abordar</th>
            </tr>
          </thead>
          <tbody>
            {empresas.map((empresa) => {
              const principal = empresa.contatos?.[0];
              const outros = (empresa._count?.contatos ?? 0) - (principal ? 1 : 0);
              // Telefone da empresa; sem ele, o do contato principal.
              const numero = empresa.telefone ?? principal?.telefone ?? null;
              return (
                <tr
                  key={empresa.id}
                  onClick={() => router.push(`/empresas/${empresa.id}`)}
                  className="cursor-pointer border-t border-surface-border hover:bg-surface-muted"
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selecionadas.has(empresa.id)}
                      onChange={() => alternar(empresa.id)}
                      aria-label={`Selecionar ${empresa.nome}`}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/empresas/${empresa.id}`} className="font-medium" onClick={(e) => e.stopPropagation()}>
                      {empresa.nome}
                    </Link>
                    {empresa.segmento ? <p className="text-xs opacity-60">{empresa.segmento}</p> : null}
                  </td>
                  <td className="px-4 py-3">
                    <Pilula cor={COR_STATUS[empresa.status]}>{STATUS_EMPRESA_LABEL[empresa.status]}</Pilula>
                  </td>
                  <td className="px-4 py-3">
                    {principal ? principal.nome : <span className="opacity-40">—</span>}
                    {outros > 0 ? <span className="text-xs opacity-60"> +{outros}</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    {[empresa.cidade, empresa.uf].filter(Boolean).join("/") || <span className="opacity-40">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    {empresa.origem ? ORIGEM_LABEL[empresa.origem] : <span className="opacity-40">—</span>}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="btn-ghost whitespace-nowrap"
                      onClick={() => setAbordando(empresa)}
                      title={numero ? `Preparar mensagem para ${numero}` : "Preparar mensagem (sem telefone cadastrado)"}
                    >
                      Abordar
                    </button>
                  </td>
                </tr>
              );
            })}
            {carregando && !empresas.length
              ? Array.from({ length: 5 }, (_, i) => (
                <tr key={`esqueleto-${i}`} className="border-t border-surface-border">
                  {Array.from({ length: 6 }, (_, j) => (
                    <td key={j} className="px-4 py-3">
                      <Esqueleto className={`h-4 ${j === 1 ? "w-40" : j === 0 ? "w-4" : "w-20"}`} />
                    </td>
                  ))}
                </tr>
              ))
              : null}
            {!empresas.length && !carregando ? (
              <tr>
                <td colSpan={6} className="px-4">
                  <EstadoVazio
                    icone={<IconeEmpresa />}
                    titulo="Nenhuma empresa encontrada"
                    descricao="Ajuste a busca ou os filtros, ou cadastre uma nova empresa."
                  />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {carregando && empresas.length ? (
        <p role="status" className="mt-2 text-xs text-muted-foreground">
          Atualizando lista…
        </p>
      ) : null}

      {excluindo ? (
        <ExcluirEmpresasModal
          empresas={marcadas.map((e) => ({ id: e.id, nome: e.nome }))}
          onFechar={() => setExcluindo(false)}
          onExcluidas={aoExcluir}
        />
      ) : null}

      {abordando ? (
        <AbordarModal
          empresa={abordando}
          telefone={abordando.telefone ?? abordando.contatos?.[0]?.telefone ?? null}
          contato={abordando.contatos?.[0]?.nome ?? null}
          onFechar={() => setAbordando(null)}
        />
      ) : null}

      {novaAberta ? (
        <EmpresaFormModal
          onFechar={() => setNovaAberta(false)}
          onSalvo={(empresa) => router.push(`/empresas/${empresa.id}`)}
        />
      ) : null}

    </main>
  );
}
