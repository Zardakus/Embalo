import { randomUUID } from "expo-crypto";
import type { SQLiteDatabase } from "expo-sqlite";

import { moverNaOrdem, type Direcao } from "@/dominio/ordem-itens";
import type { ItemParaPlano } from "@/dominio/progresso";

type LinhaItem = Omit<ItemParaPlano, "concluidoManual"> & {
  concluidoManual: number | null;
};

/** Itens de uma trilha, das trilhas ativas ou de todas, em ordem. */
export type FiltroItens = { trilhaId: string } | { somenteAtivas: boolean };

export async function lerItens(
  db: SQLiteDatabase,
  filtro: FiltroItens,
): Promise<ItemParaPlano[]> {
  const porTrilha = "trilhaId" in filtro;
  const onde = porTrilha
    ? "WHERE i.trilha_id = $trilhaId"
    : filtro.somenteAtivas
      ? "WHERE t.status = 'ativa'"
      : "";
  const linhas = await db.getAllAsync<LinhaItem>(
    `SELECT i.id, i.trilha_id AS trilhaId, i.titulo, i.posicao, i.concluido_manual AS concluidoManual
       FROM itens i
       JOIN trilhas t ON t.id = i.trilha_id
      ${onde}
      ORDER BY i.trilha_id, i.posicao, i.rowid`,
    porTrilha ? { $trilhaId: filtro.trilhaId } : [],
  );
  return linhas.map((linha) => ({
    ...linha,
    concluidoManual: linha.concluidoManual === null ? null : linha.concluidoManual === 1,
  }));
}

/** Itens que alguma sessão encerrada concluiu com "Sim, próximo". */
export async function idsConcluidosEmSessao(db: SQLiteDatabase): Promise<Set<string>> {
  const linhas = await db.getAllAsync<{ itemId: string }>(
    "SELECT DISTINCT item_id AS itemId FROM sessoes WHERE concluiu_item = 1 AND fim IS NOT NULL AND item_id IS NOT NULL",
    [],
  );
  return new Set(linhas.map((linha) => linha.itemId));
}

/** Acrescenta itens ao fim da trilha, na ordem recebida. */
export async function adicionarItens(
  db: SQLiteDatabase,
  trilhaId: string,
  titulos: string[],
): Promise<void> {
  if (titulos.length === 0) {
    throw new Error("Cole ao menos um item.");
  }
  const agora = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    const ultima = await db.getFirstAsync<{ maior: number | null }>(
      "SELECT MAX(posicao) AS maior FROM itens WHERE trilha_id = $trilhaId",
      { $trilhaId: trilhaId },
    );
    const primeira = (ultima?.maior ?? -1) + 1;
    for (const [indice, titulo] of titulos.entries()) {
      await db.runAsync(
        "INSERT INTO itens (id, trilha_id, titulo, posicao, criado_em) VALUES ($id, $trilhaId, $titulo, $posicao, $criadoEm)",
        {
          $id: randomUUID(),
          $trilhaId: trilhaId,
          $titulo: titulo,
          $posicao: primeira + indice,
          $criadoEm: agora,
        },
      );
    }
  });
}

export async function renomearItem(
  db: SQLiteDatabase,
  id: string,
  titulo: string,
): Promise<void> {
  const limpo = titulo.trim();
  if (limpo.length === 0) {
    throw new Error("O item precisa de um título.");
  }
  await db.runAsync("UPDATE itens SET titulo = $titulo WHERE id = $id", {
    $id: id,
    $titulo: limpo,
  });
}

/** Troca o item de lugar com o vizinho de cima (-1) ou de baixo (+1). Na ponta, não faz nada. */
export async function moverItem(
  db: SQLiteDatabase,
  id: string,
  direcao: Direcao,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const linhas = await db.getAllAsync<{ id: string; posicao: number }>(
      `SELECT id, posicao FROM itens
        WHERE trilha_id = (SELECT trilha_id FROM itens WHERE id = $id)
        ORDER BY posicao, rowid`,
      { $id: id },
    );
    const nova = moverNaOrdem(
      linhas.map((linha) => linha.id),
      id,
      direcao,
    );
    if (nova === null) return;

    // Regrava como 0, 1, 2…; só escreve o que mudou.
    const posicaoAtual = new Map(linhas.map((linha) => [linha.id, linha.posicao]));
    for (const [posicao, itemId] of nova.entries()) {
      if (posicaoAtual.get(itemId) !== posicao) {
        await db.runAsync("UPDATE itens SET posicao = $posicao WHERE id = $id", {
          $id: itemId,
          $posicao: posicao,
        });
      }
    }
  });
}

/**
 * Apaga o item. As sessões feitas nele ficam no histórico, sem item.
 * O último item da trilha não pode ser apagado: para tirá-la da tela inicial, arquive.
 */
export async function apagarItem(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    const contagem = await db.getFirstAsync<{ total: number }>(
      "SELECT COUNT(*) AS total FROM itens WHERE trilha_id = (SELECT trilha_id FROM itens WHERE id = $id)",
      { $id: id },
    );
    if ((contagem?.total ?? 0) <= 1) {
      throw new Error("A trilha precisa de ao menos um item.");
    }
    await db.runAsync("DELETE FROM itens WHERE id = $id", { $id: id });
  });
}

/** Marca à mão; a marcação prevalece sobre o que as sessões dizem. */
export async function marcarConcluido(
  db: SQLiteDatabase,
  id: string,
  concluido: boolean,
): Promise<void> {
  await db.runAsync("UPDATE itens SET concluido_manual = $valor WHERE id = $id", {
    $id: id,
    $valor: concluido ? 1 : 0,
  });
}
