import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { prazoDoCorte, type RespostaCorte } from "@/dominio/corte";
import { PREFIXOS_LEMBRETE } from "@/dominio/lembretes";
import { formatarHora, instanteDaMeta } from "@/dominio/sessao";

const CANAL = "sessao";
const CATEGORIA_CORTE = "corte";
const ACAO_SIM = "sim";
const ACAO_NAO = "nao";
/** Lembretes diários: canal próprio, para o usuário poder ajustá-los no Android à parte. */
export const CANAL_LEMBRETES = "lembretes";
export const CATEGORIA_LEMBRETE = "lembrete";
const ACAO_COMECAR = "comecar";
/** Identificadores fixos: só há uma sessão aberta, então agendar de novo substitui o aviso anterior. */
const ID_META = "meta";
const ID_CORTE = "corte";

export type SessaoParaAvisos = {
  id: string;
  nomeTrilha: string;
  inicio: Date;
  ultimaInteracao: Date;
  metaMinutos: number | null;
};

/** O que o usuário fez com um aviso: tocou nele ou num dos botões. */
export type RespostaAviso =
  | {
      /** Identifica a resposta, para não tratar a mesma duas vezes. */
      chave: string;
      aviso: "meta" | "corte";
      sessaoId: string | null;
      /** Botão de "Ainda estudando?"; `null` ao tocar no corpo. */
      resposta: RespostaCorte;
    }
  | {
      chave: string;
      aviso: "lembrete";
      /** Tocou em "Começar 5 min" (e não no corpo da notificação). */
      comecar: boolean;
      /** A trilha que o lembrete mostrava. */
      trilhaId: string | null;
    };

/** Os avisos são um extra: uma falha neles nunca pode atrapalhar a sessão. */
function semFalhar<A extends unknown[]>(
  acao: (...args: A) => Promise<void>,
): (...args: A) => Promise<void> {
  return async (...args) => {
    try {
      await acao(...args);
    } catch (erro) {
      if (__DEV__) console.warn("Falha nos avisos da sessão:", erro);
    }
  };
}

const configurar = semFalhar(async () => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: "Sessão de estudo",
      importance: AndroidImportance.HIGH,
    });
  }
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CANAL_LEMBRETES, {
      name: "Lembretes diários",
      importance: AndroidImportance.HIGH,
    });
  }
  // Os botões abrem o app, que trata a resposta em primeiro plano: não há tarefa em segundo plano.
  await Notifications.setNotificationCategoryAsync(CATEGORIA_CORTE, [
    { identifier: ACAO_SIM, buttonTitle: "Sim", options: { opensAppToForeground: true } },
    { identifier: ACAO_NAO, buttonTitle: "Não, encerrar", options: { opensAppToForeground: true } },
  ]);
  await Notifications.setNotificationCategoryAsync(CATEGORIA_LEMBRETE, [
    { identifier: ACAO_COMECAR, buttonTitle: "Começar 5 min", options: { opensAppToForeground: true } },
  ]);
});

let configuracao: Promise<void> | null = null;

/**
 * Handler, canais e categorias, feitos uma vez na abertura do app; as chamadas seguintes
 * esperam a mesma configuração. Os canais precisam existir antes de agendar e de pedir permissão.
 */
export function configurarNotificacoes(): Promise<void> {
  configuracao ??= configurar();
  return configuracao;
}

async function tirarAviso(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id);
  await Notifications.dismissNotificationAsync(id);
}

function gatilho(instante: Date): Notifications.NotificationTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: instante,
    channelId: CANAL,
  };
}

async function agendarMeta(sessao: SessaoParaAvisos, agora: Date): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(ID_META);
  const instante = instanteDaMeta(sessao.inicio, sessao.metaMinutos);
  if (instante === null || instante.getTime() <= agora.getTime()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID_META,
    content: {
      title: "Meta atingida",
      body: `~${sessao.metaMinutos} min de ${sessao.nomeTrilha}. Continue se quiser.`,
      data: { sessaoId: sessao.id },
    },
    trigger: gatilho(instante),
  });
}

/** Reagenda "Ainda estudando?" para o fim do prazo e tira da bandeja um aviso antigo. */
export const agendarCorte = semFalhar(async (sessao: SessaoParaAvisos, agora: Date = new Date()) => {
  await tirarAviso(ID_CORTE);
  const instante = prazoDoCorte(sessao.ultimaInteracao);
  if (instante.getTime() <= agora.getTime()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID_CORTE,
    content: {
      title: "Ainda estudando?",
      body: `${sessao.nomeTrilha}: sem interação desde ${formatarHora(sessao.ultimaInteracao)}. Se você parou, a sessão termina nesse horário.`,
      categoryIdentifier: CATEGORIA_CORTE,
      data: { sessaoId: sessao.id },
    },
    trigger: gatilho(instante),
  });
});

export const agendarAvisos = semFalhar(async (sessao: SessaoParaAvisos, agora: Date = new Date()) => {
  await agendarMeta(sessao, agora);
  await agendarCorte(sessao, agora);
});

/** Ao encerrar ou descartar a sessão: cancela os agendados e tira da bandeja os já mostrados. */
export const cancelarAvisos = semFalhar(async () => {
  await tirarAviso(ID_META);
  await tirarAviso(ID_CORTE);
});

/** Ainda dá para pedir a permissão (o usuário não decidiu, ou pode mudar de ideia). */
export async function permissaoPendente(): Promise<boolean> {
  try {
    const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
    return !granted && canAskAgain;
  } catch {
    return false;
  }
}

/** As notificações estão permitidas. */
export async function notificacoesPermitidas(): Promise<boolean> {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Mostra o pedido do sistema. Devolve se ficou permitido. */
export async function pedirPermissao(): Promise<boolean> {
  try {
    const { granted } = await Notifications.requestPermissionsAsync();
    return granted;
  } catch {
    return false;
  }
}

const textoOuNulo = (valor: unknown) => (typeof valor === "string" ? valor : null);

function lerResposta({ notification, actionIdentifier }: Notifications.NotificationResponse): RespostaAviso | null {
  const { identifier, content } = notification.request;
  const chave = `${identifier}|${notification.date}|${actionIdentifier}`;
  if (PREFIXOS_LEMBRETE.some((prefixo) => identifier.startsWith(prefixo))) {
    return {
      chave,
      aviso: "lembrete",
      comecar: actionIdentifier === ACAO_COMECAR,
      trilhaId: textoOuNulo(content.data?.trilhaId),
    };
  }
  if (identifier !== ID_META && identifier !== ID_CORTE) return null;
  return {
    chave,
    aviso: identifier,
    sessaoId: textoOuNulo(content.data?.sessaoId),
    resposta:
      actionIdentifier === ACAO_SIM ? "sim" : actionIdentifier === ACAO_NAO ? "nao" : null,
  };
}

/** A resposta que abriu (ou trouxe de volta) o app, se houver; depois de lida, é esquecida. */
export function lerUltimaResposta(): RespostaAviso | null {
  try {
    const resposta = Notifications.getLastNotificationResponse();
    if (resposta === null) return null;
    Notifications.clearLastNotificationResponse();
    return lerResposta(resposta);
  } catch {
    return null;
  }
}

/** Respostas recebidas com o app aberto ou em segundo plano. Devolve a função que para de ouvir. */
export function ouvirRespostas(ouvinte: (resposta: RespostaAviso) => void): () => void {
  try {
    const assinatura = Notifications.addNotificationResponseReceivedListener((resposta) => {
      const lida = lerResposta(resposta);
      if (lida === null) return;
      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        // Sem problema: a chave impede tratar a mesma resposta de novo.
      }
      ouvinte(lida);
    });
    return () => assinatura.remove();
  } catch {
    return () => {};
  }
}
