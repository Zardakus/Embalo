import { randomUUID } from "expo-crypto";
import type { SQLiteDatabase } from "expo-sqlite";

export type ResumoTrilha = {
  id: string;
  nome: string;
  totalItens: number;
};

/**
 * Cria uma trilha ativa com os itens na ordem recebida.
 * Exige nome (sem contar espaços nas pontas) e ao menos um item.
 */
export async function criarTrilha(
  db: SQLiteDatabase,
  nome: string,
  titulos: string[],
): Promise<string> {
  const nomeLimpo = nome.trim();
  if (nomeLimpo.length === 0) {
    throw new Error("A trilha precisa de um nome.");
  }
  if (titulos.length === 0) {
    throw new Error("A trilha precisa de ao menos um item.");
  }

  const trilhaId = randomUUID();
  const agora = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "INSERT INTO trilhas (id, nome, criada_em) VALUES ($id, $nome, $criadaEm)",
      { $id: trilhaId, $nome: nomeLimpo, $criadaEm: agora },
    );
    for (const [posicao, titulo] of titulos.entries()) {
      await db.runAsync(
        "INSERT INTO itens (id, trilha_id, titulo, posicao, criado_em) VALUES ($id, $trilhaId, $titulo, $posicao, $criadoEm)",
        {
          $id: randomUUID(),
          $trilhaId: trilhaId,
          $titulo: titulo,
          $posicao: posicao,
          $criadoEm: agora,
        },
      );
    }
  });

  return trilhaId;
}

/** Trilhas ativas com a quantidade de itens, das mais recentes para as mais antigas. */
export async function listarTrilhas(db: SQLiteDatabase): Promise<ResumoTrilha[]> {
  return db.getAllAsync<ResumoTrilha>(
    `SELECT t.id, t.nome, COUNT(i.id) AS totalItens
       FROM trilhas t
       LEFT JOIN itens i ON i.trilha_id = t.id
      WHERE t.status = 'ativa'
      GROUP BY t.id
      ORDER BY t.criada_em DESC, t.rowid DESC`,
    [],
  );
}
