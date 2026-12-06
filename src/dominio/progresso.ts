export type TrilhaParaPlano = {
  id: string;
  nome: string;
  criadaEm: string;
  /** Vezes por semana em que a trilha deve aparecer. */
  frequenciaSemanal: number;
};

export type ItemParaPlano = {
  id: string;
  trilhaId: string;
  titulo: string;
  posicao: number;
  /** `true`/`false` quando o usuário marcou à mão; `null` quando vale o que as sessões dizem. */
  concluidoManual: boolean | null;
};

export type ProximoEstudo = {
  trilha: TrilhaParaPlano;
  item: ItemParaPlano;
};

/**
 * Um item está concluído se o usuário o marcou à mão, ou, sem marcação manual,
 * se alguma sessão desse item terminou com "Sim, próximo".
 */
export function itemConcluido(
  item: ItemParaPlano,
  idsConcluidosEmSessao: ReadonlySet<string>,
): boolean {
  if (item.concluidoManual !== null) {
    return item.concluidoManual;
  }
  return idsConcluidosEmSessao.has(item.id);
}

/** Das criadas primeiro para as mais recentes. */
export function ordenarPorCriacao<T extends { criadaEm: string }>(trilhas: readonly T[]): T[] {
  return [...trilhas].sort((a, b) => a.criadaEm.localeCompare(b.criadaEm));
}

export type ProgressoTrilha = { total: number; concluidos: number };

/** Total de itens e quantos estão concluídos, por trilha. */
export function contarConcluidos(
  itens: readonly ItemParaPlano[],
  idsConcluidosEmSessao: ReadonlySet<string>,
): Map<string, ProgressoTrilha> {
  const progresso = new Map<string, ProgressoTrilha>();
  for (const item of itens) {
    const atual = progresso.get(item.trilhaId) ?? { total: 0, concluidos: 0 };
    progresso.set(item.trilhaId, {
      total: atual.total + 1,
      concluidos: atual.concluidos + (itemConcluido(item, idsConcluidosEmSessao) ? 1 : 0),
    });
  }
  return progresso;
}
