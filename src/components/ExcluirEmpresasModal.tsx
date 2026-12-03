"use client";

import { useState } from "react";
import { chamar, mensagemDeErro } from "@/lib/cliente";
import { Erro, Modal } from "./ui";

export type ResultadoExclusao = {
  excluidas: number;
  contatos: number;
  negocios: number;
  bloqueadas: { id: string; nome: string; abertos: number }[];
};

/** Quantidade que exige digitar a confirmação: apagar várias de uma vez não pode ser um clique distraído. */
const LIMITE_SEM_DIGITAR = 1;
const PALAVRA = "EXCLUIR";

/**
 * Confirmação da exclusão definitiva. Mostra o que será apagado junto (contatos e negócios) e,
 * em lote, pede para digitar EXCLUIR. Empresas com negócio aberto são recusadas pelo servidor.
 */
export default function ExcluirEmpresasModal({
  empresas,
  contatos,
  negocios,
  onFechar,
  onExcluidas,
}: {
  empresas: { id: string; nome: string }[];
  /** Contagens conhecidas na tela (podem não incluir itens arquivados); opcionais. */
  contatos?: number;
  negocios?: number;
  onFechar: () => void;
  onExcluidas: (resultado: ResultadoExclusao) => void;
}) {
  const [confirmacao, setConfirmacao] = useState("");
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const varias = empresas.length > LIMITE_SEM_DIGITAR;
  const liberado = !varias || confirmacao.trim().toUpperCase() === PALAVRA;

  async function excluir() {
    setExcluindo(true);
    setErro(null);
    try {
      const resultado =
        empresas.length === 1
          ? await chamar<ResultadoExclusao>(`/api/empresas/${empresas[0].id}`, { method: "DELETE" })
          : await chamar<ResultadoExclusao>("/api/empresas/excluir", { method: "POST", body: { ids: empresas.map((e) => e.id) } });
      onExcluidas(resultado);
    } catch (e) {
      setErro(mensagemDeErro(e));
      setExcluindo(false);
    }
  }

  const detalhes = [
    contatos ? `${contatos} contato${contatos === 1 ? "" : "s"}` : null,
    negocios ? `${negocios} negócio${negocios === 1 ? "" : "s"}` : null,
  ].filter(Boolean);

  return (
    <Modal titulo={varias ? `Excluir ${empresas.length} empresas?` : "Excluir empresa?"} onFechar={excluindo ? () => {} : onFechar}>
      <p className="mt-3 text-sm">
        {varias ? (
          <>
            As {empresas.length} empresas selecionadas serão <strong>apagadas definitivamente</strong>.
          </>
        ) : (
          <>
            <strong>{empresas[0].nome}</strong> será <strong>apagada definitivamente</strong>.
          </>
        )}{" "}
        Os contatos e os negócios dela, com todo o histórico, também serão apagados
        {detalhes.length ? ` (${detalhes.join(" e ")} visíveis agora)` : ""}. Não dá para desfazer.
      </p>
      <p className="mt-2 text-sm opacity-70">
        Só quer tirar da lista? Use <em>Arquivar</em>: nada é apagado e dá para restaurar.
      </p>

      {varias ? (
        <label className="mt-4 block text-sm">
          Digite <strong>{PALAVRA}</strong> para confirmar
          <input
            className="input mt-1"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            autoComplete="off"
            autoFocus
          />
        </label>
      ) : null}

      <Erro>{erro}</Erro>

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onFechar} disabled={excluindo}>
          Cancelar
        </button>
        <button
          type="button"
          onClick={excluir}
          disabled={!liberado || excluindo}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {excluindo ? "Excluindo…" : "Excluir definitivamente"}
        </button>
      </div>
    </Modal>
  );
}
