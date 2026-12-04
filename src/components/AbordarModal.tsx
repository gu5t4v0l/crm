"use client";

import { useState } from "react";
import {
  CONTATADO_OPCOES,
  EVIDENCIAS,
  FOCOS,
  LIMITE_IDEIA,
  LIMITE_IDEIA_CURTA,
  LIMITE_OBSERVACAO,
  linkWhatsapp,
  MODELOS_ABORDAGEM,
  montarAbordagem,
  NIVEL_ROTULO,
  RAMOS,
  ramoDeSegmento,
  recomendarModelo,
  type Contatado,
  type Evidencia,
  type Foco,
  type ModeloAbordagem,
  type NivelConfianca,
  type Ramo,
} from "@/lib/abordagem";
import { chamar, mensagemDeErro } from "@/lib/cliente";
import { Erro, Modal } from "./ui";

// Ajustes rápidos que a IA aplica à mensagem; o campo livre cobre qualquer outro pedido.
const AJUSTES_RAPIDOS = [
  "Mais curta",
  "Mais direta",
  "Mais descontraída",
  "Mais formal",
  "Destacar o ganho para o cliente",
];

type Analise = { nivel: NivelConfianca; oportunidade: string; solucao: string; justificativa: string };

const COR_NIVEL: Record<NivelConfianca, string> = {
  ALTO: "bg-emerald-500/15 text-emerald-500",
  MEDIO: "bg-amber-500/15 text-amber-500",
  BAIXO: "bg-surface-muted opacity-80",
};

/**
 * Abordagem em dois passos: primeiro as suas respostas (histórico, o que você observou, ideia); depois a mensagem
 * escrita pela IA a partir delas, com a análise ao lado, editável, que abre no WhatsApp. O modelo pronto (sem IA)
 * continua disponível como alternativa.
 */
export default function AbordarModal({
  empresa,
  telefone,
  contato,
  onFechar,
}: {
  empresa: { nome: string; segmento: string | null };
  telefone: string | null;
  contato: string | null;
  onFechar: () => void;
}) {
  const [passo, setPasso] = useState<"perguntas" | "mensagem">("perguntas");
  const [contatado, setContatado] = useState<Contatado>("NUNCA");
  const [preferirCurta, setPreferirCurta] = useState(false);
  const [evidencia, setEvidencia] = useState<Evidencia>("NENHUMA");
  const [observacao, setObservacao] = useState("");
  const [ramo, setRamo] = useState<Ramo>(() => ramoDeSegmento(empresa.segmento));
  const [foco, setFoco] = useState<Foco>("ABERTO");
  const [ideia, setIdeia] = useState("");
  const [nome, setNome] = useState(contato?.trim().split(/\s+/)[0] ?? "");

  // Origem da mensagem: escrita pela IA (com análise) ou montada a partir de um modelo pronto.
  const [origem, setOrigem] = useState<"ia" | "modelo">("ia");
  const [analise, setAnalise] = useState<Analise | null>(null);
  const [modelo, setModelo] = useState<ModeloAbordagem>("COMPLETA");
  const [motivo, setMotivo] = useState("");
  const [texto, setTexto] = useState("");
  const [copiado, setCopiado] = useState(false);

  const [gerando, setGerando] = useState(false);
  const [pedidoLivre, setPedidoLivre] = useState("");
  const [ajustando, setAjustando] = useState(false);
  const [erroIA, setErroIA] = useState<string | null>(null);
  // Texto anterior, para desfazer um ajuste ou uma nova geração.
  const [anterior, setAnterior] = useState<string | null>(null);

  const ramoRotulo = RAMOS.find((r) => r.valor === ramo)?.rotulo ?? "não informado";
  const dados = () => ({ empresa: empresa.nome, contato: nome.trim() || null, ramo, foco, ideia });

  async function gerar() {
    setErroIA(null);
    setGerando(true);
    try {
      const r = await chamar<Analise & { mensagem: string }>("/api/abordagem/gerar", {
        body: {
          empresa: empresa.nome,
          segmento: empresa.segmento,
          ramo: ramoRotulo,
          contato: nome.trim() || null,
          contatado,
          curta: preferirCurta,
          foco,
          evidencia,
          observacao,
          ideia,
        },
      });
      setAnterior(passo === "mensagem" && texto.trim() ? texto : null);
      setAnalise({ nivel: r.nivel, oportunidade: r.oportunidade, solucao: r.solucao, justificativa: r.justificativa });
      setTexto(r.mensagem);
      setOrigem("ia");
      setCopiado(false);
      setPasso("mensagem");
    } catch (e) {
      setErroIA(mensagemDeErro(e));
    } finally {
      setGerando(false);
    }
  }

  function usarModelo() {
    const rec = recomendarModelo({ contatado, preferirCurta });
    setOrigem("modelo");
    setAnalise(null);
    setModelo(rec.modelo);
    setMotivo(rec.motivo);
    setTexto(montarAbordagem(rec.modelo, dados()));
    setCopiado(false);
    setAnterior(null);
    setErroIA(null);
    setPasso("mensagem");
  }

  async function pedirAjuste(pedido: string) {
    if (!texto.trim()) return;
    setErroIA(null);
    setAjustando(true);
    try {
      const r = await chamar<{ texto: string }>("/api/abordagem/ajustar", {
        body: { alvo: "mensagem", texto, pedido, empresa: empresa.nome, ramo: ramoRotulo, contato: nome.trim() || null },
      });
      setAnterior(texto);
      setTexto(r.texto);
      setPedidoLivre("");
      setCopiado(false);
    } catch (e) {
      setErroIA(mensagemDeErro(e));
    } finally {
      setAjustando(false);
    }
  }

  function trocar(m: ModeloAbordagem) {
    setAnterior(null);
    setModelo(m);
    setTexto(montarAbordagem(m, dados()));
    setCopiado(false);
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  const link = linkWhatsapp(telefone, texto);
  const ocupado = gerando || ajustando;

  return (
    <Modal titulo={`Abordar ${empresa.nome}`} onFechar={onFechar}>
      {passo === "perguntas" ? (
        <>
          <p className="mt-2 text-sm opacity-70">
            Responda sobre a empresa. A IA analisa as suas respostas e escreve a mensagem.
          </p>

          <Pergunta titulo="Já houve contato com essa empresa?">
            {CONTATADO_OPCOES.map((o) => (
              <Opcao key={o.valor} ativa={contatado === o.valor} dica={o.dica} onClick={() => setContatado(o.valor)}>
                {o.rotulo}
              </Opcao>
            ))}
          </Pergunta>

          {contatado === "NUNCA" ? (
            <Pergunta titulo="Qual o tamanho da mensagem?">
              <Opcao ativa={!preferirCurta} dica="Se apresenta e mostra uma ideia" onClick={() => setPreferirCurta(false)}>
                Completa
              </Opcao>
              <Opcao ativa={preferirCurta} dica="Poucas linhas, direto ao ponto" onClick={() => setPreferirCurta(true)}>
                Curta
              </Opcao>
            </Pergunta>
          ) : null}

          <Pergunta titulo="Como você conheceu a experiência dessa empresa?">
            {EVIDENCIAS.map((o) => (
              <Opcao key={o.valor} ativa={evidencia === o.valor} dica={o.dica} onClick={() => setEvidencia(o.valor)}>
                {o.rotulo}
              </Opcao>
            ))}
          </Pergunta>

          <label className="mt-4 block text-sm font-medium">
            O que você observou <span className="font-normal opacity-60">(opcional, mas é o que personaliza)</span>
            <textarea
              className="input mt-1 min-h-24 resize-y font-normal leading-relaxed"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value.slice(0, LIMITE_OBSERVACAO))}
              placeholder="Ex.: o catálogo do site não deixa claro se o item vem com acompanhamento e é difícil navegar entre as categorias. Só o que você realmente viu: a IA não inventa o resto."
            />
            <span className="mt-1 flex justify-between text-xs font-normal opacity-60">
              <span>Sem observações, a IA faz uma mensagem exploratória (confiança baixa).</span>
              <span>
                {observacao.length}/{LIMITE_OBSERVACAO}
              </span>
            </span>
          </label>

          <Pergunta titulo="O que você quer apresentar?">
            {FOCOS.map((o) => (
              <Opcao key={o.valor} ativa={foco === o.valor} dica={o.dica} onClick={() => setFoco(o.valor)}>
                {o.rotulo}
              </Opcao>
            ))}
          </Pergunta>

          <label className="mt-4 block text-sm font-medium">
            Escopo e sua ideia de solução <span className="font-normal opacity-60">(opcional)</span>
            <textarea
              className="input mt-1 min-h-24 resize-y font-normal leading-relaxed"
              value={ideia}
              onChange={(e) => setIdeia(e.target.value.slice(0, LIMITE_IDEIA))}
              placeholder="Descreva como você imagina resolver. Ex.: um catálogo com filtros e um carrinho que já monta o pedido no WhatsApp."
            />
            <span className="mt-1 flex justify-between text-xs font-normal opacity-60">
              <span>
                A IA usa a sua ideia como base. No modelo pronto, entra nas suas palavras (na versão curta, só até{" "}
                {LIMITE_IDEIA_CURTA} caracteres).
              </span>
              <span>
                {ideia.length}/{LIMITE_IDEIA}
              </span>
            </span>
          </label>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              Ramo da empresa
              <select className="input mt-1" value={ramo} onChange={(e) => setRamo(e.target.value as Ramo)}>
                {RAMOS.map((r) => (
                  <option key={r.valor} value={r.valor}>
                    {r.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Nome de quem vai receber <span className="opacity-60">(opcional)</span>
              <input
                className="input mt-1"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Maria"
                autoComplete="off"
              />
            </label>
          </div>

          <Erro>{erroIA}</Erro>

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn-ghost mr-auto" onClick={onFechar}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={usarModelo}
              disabled={gerando}
              title="Monta a mensagem a partir de um texto padrão, sem usar a IA"
            >
              Usar modelo pronto
            </button>
            <button type="button" className="btn-primary" onClick={gerar} disabled={gerando}>
              {gerando ? "Analisando…" : "Gerar mensagem com IA"}
            </button>
          </div>
        </>
      ) : (
        <>
          {origem === "ia" && analise ? (
            <div className="mt-3 rounded-lg bg-brand-teal-soft px-3 py-2 text-sm">
              <p className="flex items-center gap-2">
                <strong>Análise da IA</strong>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COR_NIVEL[analise.nivel]}`}>
                  Confiança {NIVEL_ROTULO[analise.nivel].toLowerCase()}
                </span>
              </p>
              <dl className="mt-1.5 space-y-1">
                <div>
                  <dt className="inline font-medium">Oportunidade: </dt>
                  <dd className="inline">{analise.oportunidade}</dd>
                </div>
                <div>
                  <dt className="inline font-medium">Solução: </dt>
                  <dd className="inline">{analise.solucao}</dd>
                </div>
                <div>
                  <dt className="inline font-medium">Por quê: </dt>
                  <dd className="inline">{analise.justificativa}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <>
              <p className="mt-3 rounded-lg bg-brand-teal-soft px-3 py-2 text-sm">
                <strong>Modelo pronto: {MODELOS_ABORDAGEM.find((m) => m.valor === modelo)?.rotulo}.</strong> {motivo}
              </p>
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Modelo da mensagem">
                {MODELOS_ABORDAGEM.map((m) => (
                  <Opcao key={m.valor} ativa={modelo === m.valor} dica={m.dica} onClick={() => trocar(m.valor)}>
                    {m.rotulo}
                  </Opcao>
                ))}
              </div>
            </>
          )}

          <label className="mt-4 block text-sm">
            Mensagem <span className="opacity-60">(pode editar antes de enviar)</span>
            <textarea
              className="input mt-1 min-h-48 resize-y leading-relaxed"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setCopiado(false);
              }}
            />
          </label>

          <div className="mt-3 rounded-lg border border-surface-border p-3">
            <p className="text-sm font-medium">
              Ajustar com IA <span className="font-normal opacity-60">(só quando precisar)</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {AJUSTES_RAPIDOS.map((a) => (
                <button
                  key={a}
                  type="button"
                  disabled={ocupado}
                  onClick={() => pedirAjuste(a)}
                  className="rounded-full border border-surface-border px-3 py-1 text-xs font-medium opacity-80 hover:bg-surface-muted disabled:opacity-40"
                >
                  {a}
                </button>
              ))}
            </div>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (pedidoLivre.trim()) pedirAjuste(pedidoLivre.trim());
              }}
            >
              <input
                className="input"
                value={pedidoLivre}
                onChange={(e) => setPedidoLivre(e.target.value.slice(0, 300))}
                placeholder="Ou peça: ex. mencionar que atendemos todo o Brasil"
                aria-label="Pedido de ajuste para a IA"
                disabled={ocupado}
              />
              <button type="submit" className="btn-ghost whitespace-nowrap" disabled={ocupado || !pedidoLivre.trim()}>
                {ajustando ? "Ajustando…" : "Ajustar"}
              </button>
            </form>
            <div className="mt-2 flex items-center gap-3 text-xs opacity-70">
              <span>A IA só reescreve: não inventa preço, prazo, cliente nem link.</span>
              {anterior !== null ? (
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    setTexto(anterior);
                    setAnterior(null);
                  }}
                >
                  Desfazer
                </button>
              ) : null}
            </div>
            <Erro>{erroIA}</Erro>
          </div>

          <p className="mt-2 text-xs opacity-60">
            {telefone
              ? `Será enviada para ${telefone}. O WhatsApp abre com o texto pronto e você confirma o envio lá.`
              : "Esta empresa não tem telefone cadastrado. Copie a mensagem ou cadastre um número."}
          </p>

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn-ghost mr-auto" onClick={() => setPasso("perguntas")}>
              Voltar às respostas
            </button>
            {origem === "ia" ? (
              <button type="button" className="btn-ghost" onClick={gerar} disabled={ocupado}>
                {gerando ? "Gerando…" : "Gerar de novo"}
              </button>
            ) : null}
            <button type="button" className="btn-ghost" onClick={copiar}>
              {copiado ? "Copiado!" : "Copiar mensagem"}
            </button>
            {link ? (
              <a href={link} target="_blank" rel="noopener noreferrer" className="btn-primary inline-block text-center">
                Abrir no WhatsApp
              </a>
            ) : null}
          </div>
        </>
      )}
    </Modal>
  );
}

function Pergunta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-4">
      <legend className="text-sm font-medium">{titulo}</legend>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={titulo}>
        {children}
      </div>
    </fieldset>
  );
}

function Opcao({
  ativa,
  dica,
  onClick,
  children,
}: {
  ativa: boolean;
  dica?: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativa}
      title={dica}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        ativa ? "border-brand-teal bg-brand-teal-soft" : "border-surface-border opacity-70 hover:bg-surface-muted"
      }`}
    >
      {children}
    </button>
  );
}
