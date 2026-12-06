/** Para cima (-1) ou para baixo (+1) na lista. */
export type Direcao = -1 | 1;

/**
 * Troca o item de lugar com o vizinho na direção pedida.
 * Devolve a nova ordem, ou `null` se o item já está na ponta ou não está na lista.
 */
export function moverNaOrdem(
  ids: readonly string[],
  id: string,
  direcao: Direcao,
): string[] | null {
  const origem = ids.indexOf(id);
  const destino = origem + direcao;
  if (origem === -1 || destino < 0 || destino >= ids.length) {
    return null;
  }
  const nova = [...ids];
  nova[origem] = ids[destino];
  nova[destino] = id;
  return nova;
}
