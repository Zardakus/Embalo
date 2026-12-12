import { diaDeEstudo, indiceNaSemana, somarDias } from "./dia-de-estudo";
import { planejarDia, type DadosDoPlano, type SessaoDaTrilha } from "./plano-do-dia";
import { sessaoValida } from "./sessao";

/** Horário do dia no formato `HH:MM`. */
export type Horario = string;

export type AjustesLembretes = {
  ativo: boolean;
  horarioPadrao: Horario;
  /** Um horário por dia, de segunda (0) a domingo (6); `null` quando o padrão vale todo dia. */
  horariosPorDia: Horario[] | null;
  ultimaChanceAtiva: boolean;
  ultimaChanceHorario: Horario;
};

export const AJUSTES_PADRAO: AjustesLembretes = {
  ativo: false,
  horarioPadrao: "19:00",
  horariosPorDia: null,
  ultimaChanceAtiva: false,
  ultimaChanceHorario: "21:30",
};

/** O dia de estudo vira às 4h: um lembrete de madrugada cairia no dia anterior. */
export const HORARIO_MINIMO: Horario = "05:00";
export const HORARIO_MAXIMO: Horario = "23:59";
/** A última chance só vale se vier pelo menos este tempo depois do lembrete do dia. */
export const FOLGA_ULTIMA_CHANCE_MIN = 30;
/** Quantos dias de estudo ficam agendados; o app reagenda ao abrir e ao encerrar sessão. */
export const DIAS_AGENDADOS = 14;
/** Prefixos dos identificadores, para cancelar só os lembretes (e não os avisos da sessão). */
export const PREFIXOS_LEMBRETE = ["lembrete-", "ultima-chance-"] as const;

const doisDigitos = (n: number) => n.toString().padStart(2, "0");

/** Minutos desde a meia-noite; `null` se o texto não for um horário `HH:MM`. */
export function minutosDoHorario(horario: string): number | null {
  const partes = /^(\d{2}):(\d{2})$/.exec(horario);
  if (partes === null) return null;
  const horas = Number(partes[1]);
  const minutos = Number(partes[2]);
  return horas < 24 && minutos < 60 ? horas * 60 + minutos : null;
}

export function horarioDeMinutos(minutos: number): Horario {
  return `${doisDigitos(Math.floor(minutos / 60))}:${doisDigitos(minutos % 60)}`;
}

/** Horário entre 05:00 e 23:59. */
export function horarioValido(horario: string): boolean {
  const minutos = minutosDoHorario(horario);
  return (
    minutos !== null &&
    minutos >= (minutosDoHorario(HORARIO_MINIMO) as number) &&
    minutos <= (minutosDoHorario(HORARIO_MAXIMO) as number)
  );
}

/** Lança um erro com a explicação se algum horário for inválido. */
export function validarAjustes(ajustes: AjustesLembretes): void {
  const horarios = [
    ajustes.horarioPadrao,
    ajustes.ultimaChanceHorario,
    ...(ajustes.horariosPorDia ?? []),
  ];
  if (ajustes.horariosPorDia !== null && ajustes.horariosPorDia.length !== 7) {
    throw new Error("Informe um horário para cada dia da semana.");
  }
  if (!horarios.every(horarioValido)) {
    throw new Error(`Escolha um horário entre ${HORARIO_MINIMO} e ${HORARIO_MAXIMO}.`);
  }
}

/** O horário do lembrete num dia de estudo (`AAAA-MM-DD`). */
export function horarioDoDia(ajustes: AjustesLembretes, dia: string): Horario {
  return ajustes.horariosPorDia?.[indiceNaSemana(dia)] ?? ajustes.horarioPadrao;
}

export type TipoLembrete = "lembrete" | "ultima-chance";

export type LembreteAgendado = {
  id: string;
  tipo: TipoLembrete;
  instante: Date;
  trilhaId: string;
  itemId: string;
  titulo: string;
  corpo: string;
};

/** Houve sessão válida (≥ 5 min) no dia de estudo. */
export function estudouNoDia(sessoes: readonly SessaoDaTrilha[], dia: string): boolean {
  return sessoes.some((sessao) => sessaoValida(sessao.duracaoSeg) && diaDeEstudo(sessao.inicio) === dia);
}

/** O instante `HH:MM` no dia de calendário do dia de estudo (horários ≥ 05:00 ficam no mesmo dia). */
function instanteNoDia(dia: string, minutos: number): Date {
  const [ano, mes, diaDoMes] = dia.split("-").map(Number);
  return new Date(ano, mes - 1, diaDoMes, Math.floor(minutos / 60), minutos % 60);
}

/**
 * Os lembretes dos próximos dias de estudo, a partir de hoje.
 *
 * Cada dia tem o lembrete no seu horário e, se ligada, a última chance. Ficam de fora:
 * horários que já passaram; hoje, se já houve sessão válida ou há uma sessão aberta;
 * e dias sem trilha ativa com item pendente. O texto é a trilha do dia e o próximo item
 * naquele instante, supondo que nada mais seja estudado até lá.
 */
export function planejarLembretes({
  ajustes,
  agora,
  estudo,
  sessaoAberta,
  dias = DIAS_AGENDADOS,
}: {
  ajustes: AjustesLembretes;
  agora: Date;
  estudo: DadosDoPlano;
  sessaoAberta: boolean;
  dias?: number;
}): LembreteAgendado[] {
  if (!ajustes.ativo) return [];

  const hoje = diaDeEstudo(agora);
  const pularHoje = sessaoAberta || estudouNoDia(estudo.sessoes, hoje);
  const lembretes: LembreteAgendado[] = [];

  for (let i = pularHoje ? 1 : 0; i < dias; i++) {
    const dia = somarDias(hoje, i);
    const minutosLembrete = minutosDoHorario(horarioDoDia(ajustes, dia));
    if (minutosLembrete === null) continue;

    const horarios: { tipo: TipoLembrete; minutos: number }[] = [
      { tipo: "lembrete", minutos: minutosLembrete },
    ];
    const minutosUltimaChance = minutosDoHorario(ajustes.ultimaChanceHorario);
    if (
      ajustes.ultimaChanceAtiva &&
      minutosUltimaChance !== null &&
      minutosUltimaChance - minutosLembrete >= FOLGA_ULTIMA_CHANCE_MIN
    ) {
      horarios.push({ tipo: "ultima-chance", minutos: minutosUltimaChance });
    }

    for (const { tipo, minutos } of horarios) {
      const instante = instanteNoDia(dia, minutos);
      if (instante.getTime() <= agora.getTime()) continue;
      const [proximo] = planejarDia({ ...estudo, agora: instante });
      if (proximo === undefined) continue;

      const assunto = `${proximo.trilha.nome} · ${proximo.item.titulo}`;
      lembretes.push({
        id: `${tipo}-${dia}`,
        tipo,
        instante,
        trilhaId: proximo.trilha.id,
        itemId: proximo.item.id,
        titulo: tipo === "lembrete" ? assunto : "Última chance hoje",
        corpo:
          tipo === "lembrete"
            ? "Comece com 5 minutos: já conta o dia."
            : `${assunto}: 5 minutos ainda contam o dia.`,
      });
    }
  }
  return lembretes;
}
