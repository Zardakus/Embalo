import { Alert } from "react-native";

/** Pergunta antes de uma ação que muda a trilha; resolve `true` só se o usuário confirmar. */
export function confirmar({
  titulo,
  mensagem,
  acao,
}: {
  titulo: string;
  mensagem: string;
  /** Texto do botão que confirma, ex.: "Arquivar". */
  acao: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: acao, style: "destructive", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export function confirmarArquivar(nome: string): Promise<boolean> {
  return confirmar({
    titulo: `Arquivar “${nome}”?`,
    mensagem: "Ela sai da tela inicial. As sessões dela continuam no histórico.",
    acao: "Arquivar",
  });
}
