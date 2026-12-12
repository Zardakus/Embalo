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

/** Quando a meta suave da trilha é atingida; `null` se a trilha não tem meta. */
export function instanteDaMeta(inicio: Date, metaMinutos: number | null): Date | null {
  return metaMinutos === null ? null : new Date(inicio.getTime() + metaMinutos * 60_000);
}

/** A meta suave só avisa: o cronômetro continua depois dela. */
export function metaAtingida(inicio: Date, metaMinutos: number | null, agora: Date): boolean {
  const instante = instanteDaMeta(inicio, metaMinutos);
  return instante !== null && agora.getTime() >= instante.getTime();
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

/** Hora local `HH:MM`, como em "sem interação desde 14:32". */
export function formatarHora(instante: Date): string {
  const doisDigitos = (n: number) => n.toString().padStart(2, "0");
  return `${doisDigitos(instante.getHours())}:${doisDigitos(instante.getMinutes())}`;
}
