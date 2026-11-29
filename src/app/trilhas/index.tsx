import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { listarTrilhas, type ResumoTrilha } from "@/db/trilhas";

export default function Trilhas() {
  const db = useSQLiteContext();
  const [trilhas, setTrilhas] = useState<ResumoTrilha[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      listarTrilhas(db).then((lista) => {
        if (ativo) setTrilhas(lista);
      });
      return () => {
        ativo = false;
      };
    }, [db]),
  );

  const novaTrilha = () => router.push("/trilhas/nova");

  if (trilhas === null) {
    return null;
  }

  if (trilhas.length === 0) {
    return (
      <View style={styles.vazio}>
        <Text style={styles.vazioTitulo}>Nenhuma trilha ainda</Text>
        <Text style={styles.vazioTexto}>
          Crie uma trilha colando a lista de lições ou aulas do que você estuda.
        </Text>
        <Botao titulo="Criar trilha" onPress={novaTrilha} />
      </View>
    );
  }

  return (
    <FlatList
      data={trilhas}
      keyExtractor={(trilha) => trilha.id}
      contentContainerStyle={styles.lista}
      ListHeaderComponent={<Botao titulo="Nova trilha" onPress={novaTrilha} />}
      renderItem={({ item }) => (
        <View style={styles.cartao}>
          <Text style={styles.nome}>{item.nome}</Text>
          <Text style={styles.detalhe}>
            {item.totalItens} {item.totalItens === 1 ? "item" : "itens"}
          </Text>
        </View>
      )}
    />
  );
}

function Botao({ titulo, onPress }: { titulo: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
    >
      <Text style={styles.botaoTexto}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: 16,
    gap: 12,
  },
  cartao: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#F2F4F7",
    gap: 4,
  },
  nome: {
    fontSize: 17,
    fontWeight: "600",
  },
  detalhe: {
    color: "#555",
  },
  vazio: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  vazioTitulo: {
    fontSize: 20,
    fontWeight: "700",
  },
  vazioTexto: {
    textAlign: "center",
    color: "#555",
  },
  botao: {
    alignSelf: "stretch",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#208AEF",
  },
  botaoPressionado: {
    opacity: 0.8,
  },
  botaoTexto: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
