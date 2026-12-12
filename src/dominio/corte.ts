/** Sem interação por este tempo, o app pergunta "Ainda estudando?" e corta a sessão. */
const PRAZO_PADRAO_MIN = 90;

/**
 * Minutos sem interação até o corte. Só em desenvolvimento, `EXPO_PUBLIC_CORTE_MINUTOS`
 * (no `.env.local`) encurta o prazo para testar sem esperar 90 minutos.
 */
export const PRAZO_SEM_INTERACAO_MIN = lerPrazo();

function lerPrazo(): number {
  if (__DEV__) {
    const valor = Number(process.env.EXPO_PUBLIC_CORTE_MINUTOS);
    if (Number.isFinite(valor) && valor > 0) {
      return valor;
    }
  }
  return PRAZO_PADRAO_MIN;
}

/** Instante em que vence o prazo contado da última interação. */
export function prazoDoCorte(
  ultimaInteracao: Date,
  prazoMin: number = PRAZO_SEM_INTERACAO_MIN,
): Date {
  return new Date(ultimaInteracao.getTime() + prazoMin * 60_000);
}

export function prazoVencido(
  ultimaInteracao: Date,
  agora: Date,
  prazoMin: number = PRAZO_SEM_INTERACAO_MIN,
): boolean {
  return agora.getTime() >= prazoDoCorte(ultimaInteracao, prazoMin).getTime();
}

/** Resposta à pergunta "Ainda estudando?"; `null` quando o usuário não respondeu. */
export type RespostaCorte = "sim" | "nao" | null;

export type DecisaoCorte =
  | { tipo: "nada" }
  /** "Sim": a sessão segue e o prazo recomeça agora; o tempo todo conta. */
  | { tipo: "continuar" }
  /** A sessão termina na última interação, para não registrar horas falsas. */
  | { tipo: "encerrar"; fim: Date };

/**
 * O que fazer com a sessão aberta: "Sim" continua (mesmo depois do prazo), "Não" encerra,
 * e sem resposta ela só é encerrada depois do prazo.
 */
export function decidirCorte({
  ultimaInteracao,
  agora,
  resposta,
  prazoMin = PRAZO_SEM_INTERACAO_MIN,
}: {
  ultimaInteracao: Date;
  agora: Date;
  resposta: RespostaCorte;
  prazoMin?: number;
}): DecisaoCorte {
  if (resposta === "sim") {
    return { tipo: "continuar" };
  }
  if (resposta === "nao" || prazoVencido(ultimaInteracao, agora, prazoMin)) {
    return { tipo: "encerrar", fim: ultimaInteracao };
  }
  return { tipo: "nada" };
}

/** Toques seguidos na tela da sessão gravam a interação no máximo uma vez por minuto. */
export const INTERVALO_GRAVACAO_SEG = 60;

export function deveGravarInteracao(ultimaGravada: Date | null, agora: Date): boolean {
  return (
    ultimaGravada === null ||
    agora.getTime() - ultimaGravada.getTime() >= INTERVALO_GRAVACAO_SEG * 1000
  );
}
