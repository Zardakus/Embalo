import { StyleSheet, Text, View } from "react-native";

import type { Consistencia } from "@/dominio/consistencia";

/** Constância da semana na tela inicial. Nunca destaca sequência zerada. */
export function ResumoSemana({ consistencia }: { consistencia: Consistencia }) {
  const {
    diasNaSemana,
    metaDaSemana,
    sequenciaSemanas,
    minutosNaSemana,
    percentual7Dias,
  } = consistencia;
  const marcadores = Math.max(metaDaSemana, diasNaSemana);

  return (
    <View style={styles.caixa}>
      <Text style={styles.principal}>
        {diasNaSemana} de {metaDaSemana} dias nesta semana
      </Text>
      <View
        style={styles.marcadores}
        accessible
        accessibilityLabel={`${diasNaSemana} de ${metaDaSemana} dias estudados nesta semana`}
      >
        {Array.from({ length: marcadores }, (_, indice) => (
          <View
            key={indice}
            style={[styles.marcador, indice < diasNaSemana && styles.marcadorCheio]}
          />
        ))}
      </View>

      {sequenciaSemanas > 0 && (
        <Text style={styles.linha}>
          Sequência: {sequenciaSemanas} {sequenciaSemanas === 1 ? "semana" : "semanas"}
        </Text>
      )}
      <Text style={styles.linha}>{minutosNaSemana} min nesta semana</Text>
      <Text style={styles.secundario}>Últimos 7 dias: {percentual7Dias}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: {
    alignSelf: "stretch",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#F2F4F7",
    gap: 6,
  },
  principal: {
    fontSize: 17,
    fontWeight: "700",
  },
  marcadores: {
    flexDirection: "row",
    gap: 8,
    marginVertical: 4,
  },
  marcador: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#208AEF",
  },
  marcadorCheio: {
    backgroundColor: "#208AEF",
  },
  linha: {
    fontSize: 15,
    color: "#333",
  },
  secundario: {
    fontSize: 13,
    color: "#777",
  },
});
