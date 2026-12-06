import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, SectionList, StyleSheet, Text, View } from "react-native";

import { listarTrilhas, type ResumoTrilha } from "@/db/trilhas";

type Secao = { titulo: string | null; data: ResumoTrilha[] };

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

  const secoes: Secao[] = [
    { titulo: null, data: trilhas.filter((trilha) => trilha.status === "ativa") },
    { titulo: "Arquivadas", data: trilhas.filter((trilha) => trilha.status === "arquivada") },
  ].filter((secao) => secao.data.length > 0);

  return (
    <SectionList
      sections={secoes}
      keyExtractor={(trilha) => trilha.id}
      contentContainerStyle={styles.lista}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={<Botao titulo="Nova trilha" onPress={novaTrilha} />}
      renderSectionHeader={({ section }) =>
        section.titulo ? <Text style={styles.secao}>{section.titulo}</Text> : null
      }
      renderItem={({ item }) => <Cartao trilha={item} />}
    />
  );
}

function Cartao({ trilha }: { trilha: ResumoTrilha }) {
  const arquivada = trilha.status === "arquivada";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/trilhas/[id]", params: { id: trilha.id } })}
      style={({ pressed }) => [
        styles.cartao,
        arquivada && styles.cartaoArquivado,
        pressed && styles.botaoPressionado,
      ]}
    >
      <Text style={styles.nome}>{trilha.nome}</Text>
      <Text style={styles.detalhe}>
        {trilha.concluidos} de {trilha.totalItens}{" "}
        {trilha.totalItens === 1 ? "concluído" : "concluídos"} · {trilha.frequenciaSemanal}x por
        semana
      </Text>
    </Pressable>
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
  secao: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#666",
  },
  cartao: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#F2F4F7",
    gap: 4,
  },
  cartaoArquivado: {
    opacity: 0.6,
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
