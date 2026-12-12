import { Pressable, StyleSheet, Text, View } from "react-native";

/** Escolha de um número inteiro com botões − e +, entre `minimo` e `maximo`, de `passo` em `passo`. */
export function SeletorPasso({
  valor,
  minimo,
  maximo,
  passo = 1,
  rotulo,
  onMudar,
  descricaoMenos,
  descricaoMais,
}: {
  valor: number;
  minimo: number;
  maximo: number;
  passo?: number;
  /** Texto exibido entre os botões, ex.: "3 dias por semana". */
  rotulo: string;
  onMudar: (novo: number) => void;
  descricaoMenos: string;
  descricaoMais: string;
}) {
  return (
    <View style={styles.seletor}>
      <BotaoPasso
        sinal="−"
        descricao={descricaoMenos}
        onPress={() => onMudar(Math.max(minimo, valor - passo))}
        desabilitado={valor <= minimo}
      />
      <Text style={styles.valor} accessibilityLiveRegion="polite">
        {rotulo}
      </Text>
      <BotaoPasso
        sinal="+"
        descricao={descricaoMais}
        onPress={() => onMudar(Math.min(maximo, valor + passo))}
        desabilitado={valor >= maximo}
      />
    </View>
  );
}

function BotaoPasso({
  sinal,
  descricao,
  onPress,
  desabilitado,
}: {
  sinal: string;
  descricao: string;
  onPress: () => void;
  desabilitado: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={descricao}
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={[styles.passo, desabilitado && styles.passoDesabilitado]}
    >
      <Text style={styles.passoTexto}>{sinal}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seletor: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 12,
  },
  valor: {
    fontSize: 18,
    fontWeight: "600",
  },
  passo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#208AEF",
  },
  passoDesabilitado: {
    opacity: 0.3,
  },
  passoTexto: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "700",
  },
});
