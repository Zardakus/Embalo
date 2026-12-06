import { randomUUID } from "expo-crypto";
import type { SQLiteDatabase } from "expo-sqlite";

import { duracaoSegundos } from "@/dominio/sessao";

export type SessaoAberta = {
  id: string;
  trilhaId: string;
  itemId: string | null;
  inicio: Date;
  nomeTrilha: string;
  tituloItem: string | null;
};

type LinhaSessaoAberta = {
  id: string;
  trilhaId: string;
  itemId: string | null;
  inicio: string;
  nomeTrilha: string;
  tituloItem: string | null;
};

/** A sessão ainda não encerrada (há no máximo uma), com nomes para exibir. */
export async function sessaoEmAndamento(
  db: SQLiteDatabase,
): Promise<SessaoAberta | null> {
  const linha = await db.getFirstAsync<LinhaSessaoAberta>(
    `SELECT s.id, s.trilha_id AS trilhaId, s.item_id AS itemId, s.inicio,
            t.nome AS nomeTrilha, i.titulo AS tituloItem
       FROM sessoes s
       JOIN trilhas t ON t.id = s.trilha_id
       LEFT JOIN itens i ON i.id = s.item_id
      WHERE s.fim IS NULL
      ORDER BY s.inicio DESC
      LIMIT 1`,
    [],
  );
  return linha ? { ...linha, inicio: new Date(linha.inicio) } : null;
}

/**
 * Inicia uma sessão gravando o instante de início. Se já houver uma aberta,
 * devolve a existente em vez de criar outra (toque duplo, tela reaberta).
 */
export async function iniciarSessao(
  db: SQLiteDatabase,
  trilhaId: string,
  itemId: string | null,
  agora: Date = new Date(),
): Promise<string> {
  const aberta = await db.getFirstAsync<{ id: string }>(
    "SELECT id FROM sessoes WHERE fim IS NULL LIMIT 1",
    [],
  );
  if (aberta) {
    return aberta.id;
  }

  const id = randomUUID();
  const instante = agora.toISOString();
  await db.runAsync(
    "INSERT INTO sessoes (id, trilha_id, item_id, inicio, criada_em) VALUES ($id, $trilhaId, $itemId, $inicio, $criadaEm)",
    { $id: id, $trilhaId: trilhaId, $itemId: itemId, $inicio: instante, $criadaEm: instante },
  );
  return id;
}

/**
 * Encerra a sessão gravando fim, duração e se o item foi concluído.
 * Com "Sim, próximo", desfaz um "não concluído" marcado à mão no item;
 * sem isso, a marcação manual prevaleceria e o item ficaria pendente para sempre.
 */
export async function encerrarSessao(
  db: SQLiteDatabase,
  sessao: { id: string; inicio: Date },
  fim: Date,
  concluiuItem: boolean,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const encerrada = await db.runAsync(
      "UPDATE sessoes SET fim = $fim, duracao_seg = $duracao, concluiu_item = $concluiu WHERE id = $id AND fim IS NULL",
      {
        $id: sessao.id,
        $fim: fim.toISOString(),
        $duracao: duracaoSegundos(sessao.inicio, fim),
        $concluiu: concluiuItem ? 1 : 0,
      },
    );
    if (concluiuItem && encerrada.changes > 0) {
      await db.runAsync(
        "UPDATE itens SET concluido_manual = NULL WHERE concluido_manual = 0 AND id = (SELECT item_id FROM sessoes WHERE id = $id)",
        { $id: sessao.id },
      );
    }
  });
}

/** Apaga uma sessão iniciada por engano; ela não entra no histórico. */
export async function descartarSessao(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync("DELETE FROM sessoes WHERE id = $id", { $id: id });
}
