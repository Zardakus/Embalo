import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { SeletorPasso } from "@/components/seletor-passo";
import { definirMetaSemanal } from "@/db/consistencia";
import { META_PADRAO } from "@/dominio/consistencia";

/** Primeiro acesso: escolher a meta semanal e seguir para a primeira trilha. */
export default function PrimeirosPassos() {
  const db = useSQLiteContext();
  const [meta, setMeta] = useState(META_PADRAO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function continuar() {
    setSalvando(true);
    setErro(null);
    try {
      await definirMetaSemanal(db, meta);
      router.replace("/trilhas/nova");
    } catch {
      setErro("Não foi possível salvar a meta. Tente de novo.");
      setSalvando(false);
    }
  }

  return (
    <View style={styles.tela}>
      <View style={styles.centro}>
        <Text style={styles.titulo}>Quantos dias por semana você quer estudar?</Text>
        <Text style={styles.texto}>
          Basta uma sessão de 5 minutos para o dia contar. Dá para mudar depois em Ajustes.
        </Text>
        <SeletorPasso
          valor={meta}
          minimo={1}
          maximo={7}
          rotulo={`${meta} ${meta === 1 ? "dia" : "dias"} por semana`}
          onMudar={setMeta}
          descricaoMenos="Diminuir meta"
          descricaoMais="Aumentar meta"
        />
        {erro && <Text style={styles.erro}>{erro}</Text>}
      </View>

      <Text style={styles.proximo}>Depois, você cria sua primeira trilha.</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: salvando }}
        disabled={salvando}
        onPress={continuar}
        style={({ pressed }) => [styles.botao, (pressed || salvando) && styles.pressionado]}
      >
        <Text style={styles.botaoTexto}>Continuar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    padding: 24,
    gap: 12,
  },
  centro: {
    flex: 1,
    justifyContent: "center",
    gap: 16,
  },
  titulo: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  texto: {
    fontSize: 16,
    textAlign: "center",
    color: "#555",
  },
  erro: {
    textAlign: "center",
    color: "#C62828",
  },
  proximo: {
    textAlign: "center",
    color: "#777",
  },
  botao: {
    alignItems: "center",
    paddingVertical: 18,
    borderRadius: 16,
    backgroundColor: "#208AEF",
  },
  pressionado: {
    opacity: 0.8,
  },
  botaoTexto: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "700",
  },
});
