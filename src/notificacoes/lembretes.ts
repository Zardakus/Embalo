import * as Notifications from "expo-notifications";
import type { SQLiteDatabase } from "expo-sqlite";

import { lerConta } from "@/db/conta";
import { lerDadosDoPlano } from "@/db/estudo";
import { lerAjustesLembretes } from "@/db/lembretes";
import { sessaoEmAndamento } from "@/db/sessoes";
import { diaDeEstudo } from "@/dominio/dia-de-estudo";
import { estudouNoDia, planejarLembretes, PREFIXOS_LEMBRETE } from "@/dominio/lembretes";

import { CANAL_LEMBRETES, CATEGORIA_LEMBRETE, configurarNotificacoes } from "./avisos-da-sessao";

const ehLembrete = (identificador: string) =>
  PREFIXOS_LEMBRETE.some((prefixo) => identificador.startsWith(prefixo));

async function cancelarAgendados(): Promise<void> {
  const agendados = await Notifications.getAllScheduledNotificationsAsync();
  for (const { identifier } of agendados) {
    if (ehLembrete(identifier)) await Notifications.cancelScheduledNotificationAsync(identifier);
  }
}

/** Tira da bandeja os lembretes já mostrados: depois de estudar, eles não servem mais. */
async function tirarMostrados(): Promise<void> {
  const mostrados = await Notifications.getPresentedNotificationsAsync();
  for (const { request } of mostrados) {
    if (ehLembrete(request.identifier)) {
      await Notifications.dismissNotificationAsync(request.identifier);
    }
  }
}

async function reagendar(db: SQLiteDatabase): Promise<void> {
  await configurarNotificacoes();
  const agora = new Date();
  const [conta, ajustes, permissao, estudo, aberta] = await Promise.all([
    lerConta(db),
    lerAjustesLembretes(db),
    Notifications.getPermissionsAsync(),
    lerDadosDoPlano(db),
    sessaoEmAndamento(db),
  ]);

  await cancelarAgendados();
  // Sem conta logada, nada de lembrete: quem saiu não quer ser chamado a estudar.
  if (!conta?.ativa) {
    await tirarMostrados();
    return;
  }
  if (aberta !== null || estudouNoDia(estudo.sessoes, diaDeEstudo(agora))) {
    await tirarMostrados();
  }
  if (!ajustes.ativo || !permissao.granted) return;

  const lembretes = planejarLembretes({ ajustes, agora, estudo, sessaoAberta: aberta !== null });
  for (const lembrete of lembretes) {
    await Notifications.scheduleNotificationAsync({
      identifier: lembrete.id,
      content: {
        title: lembrete.titulo,
        body: lembrete.corpo,
        categoryIdentifier: CATEGORIA_LEMBRETE,
        data: { trilhaId: lembrete.trilhaId, itemId: lembrete.itemId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: lembrete.instante,
        channelId: CANAL_LEMBRETES,
      },
    });
  }
}

let fila: Promise<void> = Promise.resolve();

/**
 * Refaz os lembretes dos próximos dias com o estado atual: conta, ajustes, permissão,
 * trilhas e sessões. Chamado ao abrir o app, ao abrir/encerrar/descartar sessão, ao mudar
 * os ajustes e ao sair da conta.
 * Uma chamada por vez, e nunca falha: os lembretes são um extra.
 */
export function reagendarLembretes(db: SQLiteDatabase): Promise<void> {
  fila = fila
    .then(() => reagendar(db))
    .catch((erro) => {
      if (__DEV__) console.warn("Falha ao agendar os lembretes:", erro);
    });
  return fila;
}
