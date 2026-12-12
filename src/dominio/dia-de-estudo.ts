/**
 * Dias de estudo como texto `AAAA-MM-DD`: fáceis de comparar, ordenar e guardar.
 *
 * O dia de estudo vira às 4h00 no fuso do aparelho (uma sessão à 1h conta no dia anterior),
 * e a semana começa na segunda-feira às 4h.
 */

const HORA_DA_VIRADA = 4;

const doisDigitos = (n: number) => n.toString().padStart(2, "0");

/** O dia de estudo a que um instante pertence (a sessão pertence ao dia em que começou). */
export function diaDeEstudo(instante: Date): string {
  const deslocado = new Date(instante.getTime());
  deslocado.setHours(deslocado.getHours() - HORA_DA_VIRADA);
  return `${deslocado.getFullYear()}-${doisDigitos(deslocado.getMonth() + 1)}-${doisDigitos(deslocado.getDate())}`;
}

function paraUTC(dia: string): Date {
  const [ano, mes, diaDoMes] = dia.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, diaDoMes));
}

function deUTC(data: Date): string {
  return `${data.getUTCFullYear()}-${doisDigitos(data.getUTCMonth() + 1)}-${doisDigitos(data.getUTCDate())}`;
}

/** Soma (ou subtrai) dias de calendário, sem depender de fuso ou horário de verão. */
export function somarDias(dia: string, quantidade: number): string {
  const data = paraUTC(dia);
  data.setUTCDate(data.getUTCDate() + quantidade);
  return deUTC(data);
}

/** Posição do dia na semana: 0 = segunda, …, 6 = domingo. */
export function indiceNaSemana(dia: string): number {
  const diaDaSemana = paraUTC(dia).getUTCDay(); // 0 = domingo
  return (diaDaSemana + 6) % 7;
}

/** A segunda-feira da semana a que o dia de estudo pertence. */
export function inicioDaSemana(dia: string): string {
  return somarDias(dia, -indiceNaSemana(dia));
}
