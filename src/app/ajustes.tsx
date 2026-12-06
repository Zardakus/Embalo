import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { definirMetaSemanal, metaSemanalAtual } from "@/db/consistencia";

const MINIMO = 1;
const MAXIMO = 7;

export default function Ajustes() {
  const db = useSQLiteContext();
  const [meta, setMeta] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    metaSemanalAtual(db).then((atual) => {
      if (ativo) setMeta(atual);
    });
    return () => {
      ativo = false;
    };
  }, [db]);

  if (meta === null) {
    return null;
  }

  async function mudar(nova: number) {
    if (nova < MINIMO || nova > MAXIMO) return;
    const anterior = meta;
    setMeta(nova);
    setErro(null);
    try {
      await definirMetaSemanal(db, nova);
    } catch {
      setMeta(anterior);
      setErro("Não foi possível salvar a meta. Tente de novo.");
    }
  }

  return (
    <View style={styles.tela}>
      <Text style={styles.titulo}>Meta semanal</Text>
      <Text style={styles.explicacao}>
        Em quantos dias da semana você quer estudar? Basta uma sessão de 5 minutos para o dia
        contar.
      </Text>

      <View style={styles.seletor}>
        <BotaoPasso
          rotulo="−"
          descricao="Diminuir meta"
          onPress={() => mudar(meta - 1)}
          desabilitado={meta <= MINIMO}
        />
        <Text style={styles.valor} accessibilityLiveRegion="polite">
          {meta} {meta === 1 ? "dia" : "dias"} por semana
        </Text>
        <BotaoPasso
          rotulo="+"
          descricao="Aumentar meta"
          onPress={() => mudar(meta + 1)}
          desabilitado={meta >= MAXIMO}
        />
      </View>

      <Text style={styles.nota}>
        Vale a partir desta semana. Semanas anteriores mantêm a meta que tinham.
      </Text>
      {erro && <Text style={styles.erro}>{erro}</Text>}
    </View>
  );
}

function BotaoPasso({
  rotulo,
  descricao,
  onPress,
  desabilitado,
}: {
  rotulo: string;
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
      <Text style={styles.passoTexto}>{rotulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    padding: 24,
    gap: 12,
  },
  titulo: {
    fontSize: 20,
    fontWeight: "700",
  },
  explicacao: {
    color: "#555",
  },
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
  nota: {
    fontSize: 13,
    color: "#777",
  },
  erro: {
    color: "#C62828",
  },
});
