import type { SQLiteDatabase } from "expo-sqlite";

import {
  escolherProximoEstudo,
  type ItemParaPlano,
  type ProximoEstudo,
  type TrilhaParaPlano,
} from "@/dominio/progresso";

export type SituacaoEstudo =
  | { tipo: "sem-trilha" }
  | { tipo: "tudo-concluido" }
  | { tipo: "proximo"; proximo: ProximoEstudo };

type LinhaItem = Omit<ItemParaPlano, "concluidoManual"> & {
  concluidoManual: number | null;
};

/** Lê trilhas ativas, itens e conclusões por sessão e decide o que estudar agora. */
export async function carregarProximoEstudo(
  db: SQLiteDatabase,
): Promise<SituacaoEstudo> {
  const trilhas = await db.getAllAsync<TrilhaParaPlano>(
    "SELECT id, nome, criada_em AS criadaEm FROM trilhas WHERE status = 'ativa'",
    [],
  );
  if (trilhas.length === 0) {
    return { tipo: "sem-trilha" };
  }

  const linhas = await db.getAllAsync<LinhaItem>(
    `SELECT i.id, i.trilha_id AS trilhaId, i.titulo, i.posicao, i.concluido_manual AS concluidoManual
       FROM itens i
       JOIN trilhas t ON t.id = i.trilha_id
      WHERE t.status = 'ativa'`,
    [],
  );
  const itens: ItemParaPlano[] = linhas.map((linha) => ({
    ...linha,
    concluidoManual: linha.concluidoManual === null ? null : linha.concluidoManual === 1,
  }));

  const concluidos = await db.getAllAsync<{ itemId: string }>(
    "SELECT DISTINCT item_id AS itemId FROM sessoes WHERE concluiu_item = 1 AND fim IS NOT NULL AND item_id IS NOT NULL",
    [],
  );

  const proximo = escolherProximoEstudo(
    trilhas,
    itens,
    new Set(concluidos.map((linha) => linha.itemId)),
  );
  return proximo ? { tipo: "proximo", proximo } : { tipo: "tudo-concluido" };
}
