import type { SQLiteDatabase } from "expo-sqlite";

import { planejarDia } from "@/dominio/plano-do-dia";
import {
  ordenarPorCriacao,
  type ProximoEstudo,
  type TrilhaParaPlano,
} from "@/dominio/progresso";

import { idsConcluidosEmSessao, lerItens } from "./itens";

export type SituacaoEstudo =
  /** Nenhuma trilha ativa; `temArquivadas` muda o convite da tela inicial. */
  | { tipo: "sem-trilha"; temArquivadas: boolean }
  /** Todas as trilhas ativas sem item pendente; `trilha` é a criada primeiro. */
  | { tipo: "tudo-concluido"; trilha: TrilhaParaPlano }
  /** `proximo` é a trilha do dia; `outras` são as demais com item pendente, em ordem. */
  | { tipo: "proximo"; proximo: ProximoEstudo; outras: ProximoEstudo[] };

type LinhaSessao = { trilhaId: string; inicio: string; duracaoSeg: number };

/** Lê trilhas ativas, itens e sessões e decide o que estudar agora. */
export async function carregarProximoEstudo(
  db: SQLiteDatabase,
  agora: Date = new Date(),
): Promise<SituacaoEstudo> {
  const trilhas = await db.getAllAsync<TrilhaParaPlano>(
    "SELECT id, nome, criada_em AS criadaEm, frequencia_semanal AS frequenciaSemanal FROM trilhas WHERE status = 'ativa'",
    [],
  );
  if (trilhas.length === 0) {
    const arquivada = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM trilhas WHERE status = 'arquivada' LIMIT 1",
      [],
    );
    return { tipo: "sem-trilha", temArquivadas: arquivada !== null };
  }

  const itens = await lerItens(db, { somenteAtivas: true });
  const sessoes = await db.getAllAsync<LinhaSessao>(
    "SELECT trilha_id AS trilhaId, inicio, duracao_seg AS duracaoSeg FROM sessoes WHERE fim IS NOT NULL AND duracao_seg IS NOT NULL",
    [],
  );
  const [proximo, ...outras] = planejarDia({
    trilhas,
    itens,
    idsConcluidosEmSessao: await idsConcluidosEmSessao(db),
    sessoes: sessoes.map((sessao) => ({ ...sessao, inicio: new Date(sessao.inicio) })),
    agora,
  });
  return proximo
    ? { tipo: "proximo", proximo, outras }
    : { tipo: "tudo-concluido", trilha: ordenarPorCriacao(trilhas)[0] };
}
