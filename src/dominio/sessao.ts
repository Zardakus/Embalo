/** Duração mínima para a sessão contar na consistência (PRD: 5 minutos). */
export const MINIMO_VALIDO_SEG = 5 * 60;

/** Segundos inteiros entre o início e o fim (ou o instante atual). Nunca negativo. */
export function duracaoSegundos(inicio: Date, fimOuAgora: Date): number {
  const ms = fimOuAgora.getTime() - inicio.getTime();
  return Math.max(0, Math.floor(ms / 1000));
}

/** A sessão conta para o dia a partir de 5 minutos. */
export function sessaoValida(duracaoSeg: number): boolean {
  return duracaoSeg >= MINIMO_VALIDO_SEG;
}

/** `mm:ss` abaixo de uma hora; `h:mm:ss` a partir dela. */
export function formatarCronometro(totalSeg: number): string {
  const seg = Math.max(0, Math.floor(totalSeg));
  const horas = Math.floor(seg / 3600);
  const minutos = Math.floor((seg % 3600) / 60);
  const segundos = seg % 60;
  const doisDigitos = (n: number) => n.toString().padStart(2, "0");
  if (horas > 0) {
    return `${horas}:${doisDigitos(minutos)}:${doisDigitos(segundos)}`;
  }
  return `${doisDigitos(minutos)}:${doisDigitos(segundos)}`;
}
