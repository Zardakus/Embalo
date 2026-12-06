import type { SQLiteDatabase } from "expo-sqlite";

import {
  escolherProximoEstudo,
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
  | { tipo: "proximo"; proximo: ProximoEstudo };

/** Lê trilhas ativas, itens e conclusões por sessão e decide o que estudar agora. */
export async function carregarProximoEstudo(
  db: SQLiteDatabase,
): Promise<SituacaoEstudo> {
  const trilhas = await db.getAllAsync<TrilhaParaPlano>(
    "SELECT id, nome, criada_em AS criadaEm FROM trilhas WHERE status = 'ativa'",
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
  const proximo = escolherProximoEstudo(trilhas, itens, await idsConcluidosEmSessao(db));
  return proximo
    ? { tipo: "proximo", proximo }
    : { tipo: "tudo-concluido", trilha: ordenarPorCriacao(trilhas)[0] };
}
