/**
 * Transforma o texto colado pelo usuário na lista de itens de uma trilha:
 * uma linha = um item, na ordem em que aparecem.
 * Linhas vazias (ou só com espaços) são ignoradas e as pontas de cada linha são aparadas.
 */
export function importarItens(texto: string): string[] {
  return texto
    .split(/\r\n|\n|\r/)
    .map((linha) => linha.trim())
    .filter((linha) => linha.length > 0);
}
