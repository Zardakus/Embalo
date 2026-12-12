import { randomUUID } from "expo-crypto";
import type { SQLiteDatabase } from "expo-sqlite";

import { PRAZO_SEM_INTERACAO_MIN } from "@/dominio/corte";
import { duracaoSegundos } from "@/dominio/sessao";

export type SessaoAberta = {
  id: string;
  trilhaId: string;
  itemId: string | null;
  inicio: Date;
  /** Último toque na tela da sessão (ou o início); o corte de 90 min conta daqui. */
  ultimaInteracao: Date;
  nomeTrilha: string;
  tituloItem: string | null;
  /** Meta suave da trilha, em minutos; `null` sem meta. */
  metaMinutos: number | null;
};

type LinhaSessaoAberta = Omit<SessaoAberta, "inicio" | "ultimaInteracao"> & {
  inicio: string;
  ultimaInteracao: string;
};

/** A sessão ainda não encerrada (há no máximo uma), com nomes para exibir. */
export async function sessaoEmAndamento(
  db: SQLiteDatabase,
): Promise<SessaoAberta | null> {
  const linha = await db.getFirstAsync<LinhaSessaoAberta>(
    `SELECT s.id, s.trilha_id AS trilhaId, s.item_id AS itemId, s.inicio,
            COALESCE(s.ultima_interacao, s.inicio) AS ultimaInteracao,
            t.nome AS nomeTrilha, i.titulo AS tituloItem, t.meta_minutos AS metaMinutos
       FROM sessoes s
       JOIN trilhas t ON t.id = s.trilha_id
       LEFT JOIN itens i ON i.id = s.item_id
      WHERE s.fim IS NULL
      ORDER BY s.inicio DESC
      LIMIT 1`,
    [],
  );
  return linha
    ? {
        ...linha,
        inicio: new Date(linha.inicio),
        ultimaInteracao: new Date(linha.ultimaInteracao),
      }
    : null;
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
 * Grava um toque na tela da sessão. Depois do prazo sem interação não grava nada:
 * aí só o "Sim" de "Ainda estudando?" retoma a sessão. Devolve se gravou.
 */
export async function registrarInteracao(
  db: SQLiteDatabase,
  id: string,
  agora: Date,
  prazoMin: number = PRAZO_SEM_INTERACAO_MIN,
): Promise<boolean> {
  const limite = new Date(agora.getTime() - prazoMin * 60_000);
  const resultado = await db.runAsync(
    `UPDATE sessoes SET ultima_interacao = $agora
      WHERE id = $id AND fim IS NULL AND COALESCE(ultima_interacao, inicio) > $limite`,
    { $id: id, $agora: agora.toISOString(), $limite: limite.toISOString() },
  );
  return resultado.changes > 0;
}

/** "Sim, ainda estudando": o prazo recomeça agora, mesmo que já tivesse vencido. */
export async function continuarSessao(
  db: SQLiteDatabase,
  id: string,
  agora: Date,
): Promise<void> {
  await db.runAsync(
    "UPDATE sessoes SET ultima_interacao = $agora WHERE id = $id AND fim IS NULL",
    { $id: id, $agora: agora.toISOString() },
  );
}

/** Desfaz um "não concluído" marcado à mão no item da sessão; sem isso, ele prevaleceria. */
const LIMPAR_NAO_CONCLUIDO_MANUAL =
  "UPDATE itens SET concluido_manual = NULL WHERE concluido_manual = 0 AND id = (SELECT item_id FROM sessoes WHERE id = $id)";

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
      await db.runAsync(LIMPAR_NAO_CONCLUIDO_MANUAL, { $id: sessao.id });
    }
  });
}

/**
 * Depois de um corte, a sessão já foi gravada como "não concluiu"; se o usuário
 * responder "Sim, próximo", marca a conclusão do item.
 */
export async function registrarConclusaoDaSessao(
  db: SQLiteDatabase,
  id: string,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const marcada = await db.runAsync(
      "UPDATE sessoes SET concluiu_item = 1 WHERE id = $id AND fim IS NOT NULL",
      { $id: id },
    );
    if (marcada.changes > 0) {
      await db.runAsync(LIMPAR_NAO_CONCLUIDO_MANUAL, { $id: id });
    }
  });
}

/** Apaga uma sessão iniciada por engano; ela não entra no histórico. */
export async function descartarSessao(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync("DELETE FROM sessoes WHERE id = $id", { $id: id });
}
