import { diaDeEstudo, inicioDaSemana } from "./dia-de-estudo";
import {
  itemConcluido,
  type ItemParaPlano,
  type ProximoEstudo,
  type TrilhaParaPlano,
} from "./progresso";
import { sessaoValida } from "./sessao";

/** Sessão encerrada, com a trilha em que foi feita. */
export type SessaoDaTrilha = { trilhaId: string; inicio: Date; duracaoSeg: number };

/** O que o plano lê do banco; com um `agora`, vira a entrada de `planejarDia`. */
export type DadosDoPlano = {
  trilhas: readonly TrilhaParaPlano[];
  itens: readonly ItemParaPlano[];
  idsConcluidosEmSessao: ReadonlySet<string>;
  sessoes: readonly SessaoDaTrilha[];
};

type Candidata = ProximoEstudo & {
  /** Frequência semanal menos os dias com sessão válida nela nesta semana. */
  deficit: number;
  /** Início da última sessão válida na trilha (ms); `null` se nunca foi estudada. */
  ultimoEstudo: number | null;
};

/** Nunca estudada vem primeiro; depois, a estudada há mais tempo. */
function compararUltimoEstudo(a: number | null, b: number | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a - b;
}

/**
 * Ordena o que estudar agora entre as trilhas ativas com item pendente.
 * A primeira é a trilha do dia; as demais aparecem em "Estudar outra trilha".
 *
 * Ordem: maior déficit semanal; empate, a estudada há mais tempo; depois, a criada primeiro.
 * Só sessões válidas (≥ 5 min) contam, e várias no mesmo dia contam um dia.
 * O item de cada trilha é o primeiro não concluído na ordem dela.
 */
export function planejarDia({
  trilhas,
  itens,
  idsConcluidosEmSessao,
  sessoes,
  agora,
}: DadosDoPlano & { agora: Date }): ProximoEstudo[] {
  const semanaAtual = inicioDaSemana(diaDeEstudo(agora));

  const diasNaSemana = new Map<string, Set<string>>();
  const ultimoEstudo = new Map<string, number>();
  for (const sessao of sessoes) {
    if (!sessaoValida(sessao.duracaoSeg)) continue;

    const instante = sessao.inicio.getTime();
    const anterior = ultimoEstudo.get(sessao.trilhaId);
    if (anterior === undefined || instante > anterior) {
      ultimoEstudo.set(sessao.trilhaId, instante);
    }

    const dia = diaDeEstudo(sessao.inicio);
    if (inicioDaSemana(dia) === semanaAtual) {
      const dias = diasNaSemana.get(sessao.trilhaId) ?? new Set<string>();
      dias.add(dia);
      diasNaSemana.set(sessao.trilhaId, dias);
    }
  }

  const candidatas: Candidata[] = [];
  for (const trilha of trilhas) {
    const pendente = itens
      .filter((item) => item.trilhaId === trilha.id)
      .sort((a, b) => a.posicao - b.posicao)
      .find((item) => !itemConcluido(item, idsConcluidosEmSessao));
    if (!pendente) continue;

    candidatas.push({
      trilha,
      item: pendente,
      deficit: trilha.frequenciaSemanal - (diasNaSemana.get(trilha.id)?.size ?? 0),
      ultimoEstudo: ultimoEstudo.get(trilha.id) ?? null,
    });
  }

  candidatas.sort(
    (a, b) =>
      b.deficit - a.deficit ||
      compararUltimoEstudo(a.ultimoEstudo, b.ultimoEstudo) ||
      a.trilha.criadaEm.localeCompare(b.trilha.criadaEm),
  );

  return candidatas.map(({ trilha, item }) => ({ trilha, item }));
}
