import { diaDeEstudo, inicioDaSemana, somarDias } from "./dia-de-estudo";
import { sessaoValida } from "./sessao";

/** Meta semanal de dias antes de o usuário escolher a dele. */
export const META_PADRAO = 3;

export type SessaoEncerrada = { inicio: Date; duracaoSeg: number };

/** A meta passa a valer na semana `semanaInicio` (segunda-feira, `AAAA-MM-DD`). */
export type MetaSemanal = { semanaInicio: string; metaDias: number };

export type Consistencia = {
  diasNaSemana: number;
  metaDaSemana: number;
  semanaBatida: boolean;
  /** Semanas batidas em sequência; a semana em andamento só soma, nunca quebra. */
  sequenciaSemanas: number;
  /** Todas as sessões encerradas da semana, inclusive as de menos de 5 min. */
  minutosNaSemana: number;
  /** Dias estudados entre hoje e os 6 dias anteriores, em % inteiro. */
  percentual7Dias: number;
  /**
   * Ontem não teve sessão válida, hoje ainda não teve e já existe histórico:
   * o botão principal vira "Volta com 5 min". Nunca ativa no primeiro uso.
   */
  modoDeVolta: boolean;
};

/** A meta que valia na semana: a mais recente definida até ela; sem nenhuma, a padrão. */
export function metaVigente(metas: readonly MetaSemanal[], semana: string): number {
  let vigente: MetaSemanal | undefined;
  for (const meta of metas) {
    if (meta.semanaInicio <= semana && (!vigente || meta.semanaInicio > vigente.semanaInicio)) {
      vigente = meta;
    }
  }
  return vigente?.metaDias ?? META_PADRAO;
}

export function calcularConsistencia({
  sessoes,
  metas,
  agora,
}: {
  sessoes: readonly SessaoEncerrada[];
  metas: readonly MetaSemanal[];
  agora: Date;
}): Consistencia {
  const hoje = diaDeEstudo(agora);
  const semanaAtual = inicioDaSemana(hoje);

  const diasEstudados = new Set<string>();
  let segundosNaSemana = 0;
  for (const sessao of sessoes) {
    const dia = diaDeEstudo(sessao.inicio);
    if (sessaoValida(sessao.duracaoSeg)) {
      diasEstudados.add(dia);
    }
    if (inicioDaSemana(dia) === semanaAtual) {
      segundosNaSemana += sessao.duracaoSeg;
    }
  }

  const diasPorSemana = new Map<string, number>();
  for (const dia of diasEstudados) {
    const semana = inicioDaSemana(dia);
    diasPorSemana.set(semana, (diasPorSemana.get(semana) ?? 0) + 1);
  }
  const batida = (semana: string) =>
    (diasPorSemana.get(semana) ?? 0) >= metaVigente(metas, semana);

  const diasNaSemana = diasPorSemana.get(semanaAtual) ?? 0;
  const metaDaSemana = metaVigente(metas, semanaAtual);
  const semanaBatida = diasNaSemana >= metaDaSemana;

  // Para trás a partir da última semana fechada. Termina antes da primeira sessão,
  // onde há 0 dias e toda meta é ≥ 1.
  let sequenciaSemanas = 0;
  for (let semana = somarDias(semanaAtual, -7); batida(semana); semana = somarDias(semana, -7)) {
    sequenciaSemanas += 1;
  }
  if (semanaBatida) {
    sequenciaSemanas += 1;
  }

  let diasNos7 = 0;
  for (let i = 0; i < 7; i += 1) {
    if (diasEstudados.has(somarDias(hoje, -i))) diasNos7 += 1;
  }

  const modoDeVolta =
    diasEstudados.size > 0 &&
    !diasEstudados.has(hoje) &&
    !diasEstudados.has(somarDias(hoje, -1));

  return {
    diasNaSemana,
    metaDaSemana,
    semanaBatida,
    sequenciaSemanas,
    minutosNaSemana: Math.floor(segundosNaSemana / 60),
    percentual7Dias: Math.round((diasNos7 / 7) * 100),
    modoDeVolta,
  };
}
