"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const semInscricao = () => () => {};

/** true quando o usuário pediu menos movimento no sistema. */
export function useMenosMovimento() {
  return useSyncExternalStore(
    (aviso) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", aviso);
      return () => mq.removeEventListener("change", aviso);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}

/** Contagem suave até o valor (count-up), 600ms com easing; instantânea com reduced-motion. */
export function useContagem(alvo: number, duracao = 600) {
  const menosMovimento = useMenosMovimento();
  const [valor, setValor] = useState(0);
  const anterior = useRef(0);

  useEffect(() => {
    const de = anterior.current;
    anterior.current = alvo;
    let quadro = 0;
    const inicio = performance.now();
    function passo(agora: number) {
      const t = menosMovimento ? 1 : Math.min(1, (agora - inicio) / duracao);
      const suave = 1 - Math.pow(1 - t, 3);
      setValor(de + (alvo - de) * suave);
      if (t < 1) quadro = requestAnimationFrame(passo);
    }
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [alvo, duracao, menosMovimento]);

  return valor;
}

/** Texto que só existe no cliente (hora/data locais), sem divergência de hidratação. */
export function useNoCliente<T>(ler: () => T, servidor: T) {
  return useSyncExternalStore(semInscricao, ler, () => servidor);
}

const EVENTO_ARMAZENAMENTO = "crm:armazenamento";

/** Valor simples no localStorage, sincronizado entre abas e componentes. */
export function useArmazenado(chave: string): [string | null, (valor: string | null) => void] {
  const valor = useSyncExternalStore(
    (aviso) => {
      window.addEventListener("storage", aviso);
      window.addEventListener(EVENTO_ARMAZENAMENTO, aviso);
      return () => {
        window.removeEventListener("storage", aviso);
        window.removeEventListener(EVENTO_ARMAZENAMENTO, aviso);
      };
    },
    () => {
      try {
        return window.localStorage.getItem(chave);
      } catch {
        return null;
      }
    },
    () => null,
  );

  function gravar(novo: string | null) {
    try {
      if (novo === null) window.localStorage.removeItem(chave);
      else window.localStorage.setItem(chave, novo);
    } catch {
      // Navegação privada/bloqueio: a meta só não fica guardada.
    }
    window.dispatchEvent(new Event(EVENTO_ARMAZENAMENTO));
  }

  return [valor, gravar];
}
