import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { carregarProximoEstudo } from "@/db/estudo";
import { iniciarSessao } from "@/db/sessoes";
import type { ProximoEstudo } from "@/dominio/progresso";

/** Outras trilhas com item pendente; tocar numa já começa a sessão nela, só desta vez. */
export default function EscolherTrilha() {
  const db = useSQLiteContext();
  const [outras, setOutras] = useState<ProximoEstudo[] | null>(null);
  const [iniciando, setIniciando] = useState(false);

  useEffect(() => {
    let ativo = true;
    carregarProximoEstudo(db).then((situacao) => {
      if (ativo) setOutras(situacao.tipo === "proximo" ? situacao.outras : []);
    });
    return () => {
      ativo = false;
    };
  }, [db]);

  if (outras === null) {
    return null;
  }

  if (outras.length === 0) {
    return (
      <View style={styles.vazio}>
        <Text style={styles.texto}>Não há outra trilha com item pendente agora.</Text>
      </View>
    );
  }

  async function comecar({ trilha, item }: ProximoEstudo) {
    if (iniciando) return;
    setIniciando(true);
    try {
      await iniciarSessao(db, trilha.id, item.id);
      router.replace("/sessao");
    } catch {
      setIniciando(false);
      Alert.alert("Não foi possível começar", "Tente de novo.");
    }
  }

  return (
    <FlatList
      data={outras}
      keyExtractor={(opcao) => opcao.trilha.id}
      contentContainerStyle={styles.lista}
      ListHeaderComponent={
        <Text style={styles.texto}>Toque numa trilha para começar a sessão nela agora.</Text>
      }
      renderItem={({ item: opcao }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Começa a sessão nesta trilha"
          accessibilityState={{ disabled: iniciando }}
          disabled={iniciando}
          onPress={() => comecar(opcao)}
          style={({ pressed }) => [styles.cartao, (pressed || iniciando) && styles.pressionado]}
        >
          <Text style={styles.nome}>{opcao.trilha.nome}</Text>
          <Text style={styles.item}>{opcao.item.titulo}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    padding: 16,
    gap: 12,
  },
  vazio: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  texto: {
    color: "#555",
  },
  cartao: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#F2F4F7",
    gap: 4,
  },
  pressionado: {
    opacity: 0.7,
  },
  nome: {
    fontSize: 17,
    fontWeight: "600",
  },
  item: {
    color: "#333",
  },
});
