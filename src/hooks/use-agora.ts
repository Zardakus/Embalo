import { useEffect, useState } from "react";
import { AppState } from "react-native";

/**
 * O instante atual, atualizado a cada segundo enquanto `ativo` e logo que o app volta ao primeiro plano.
 * O cronômetro é sempre `agora − início`, então nada precisa rodar em segundo plano.
 */
export function useAgora(ativo = true): Date {
  const [agora, setAgora] = useState(() => new Date());

  useEffect(() => {
    if (!ativo) return;
    const atualizar = () => setAgora(new Date());
    atualizar();
    const intervalo = setInterval(atualizar, 1000);
    const assinatura = AppState.addEventListener("change", (estado) => {
      if (estado === "active") atualizar();
    });
    return () => {
      clearInterval(intervalo);
      assinatura.remove();
    };
  }, [ativo]);

  return agora;
}
