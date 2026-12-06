import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { SeletorPasso } from "@/components/seletor-passo";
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

      <SeletorPasso
        valor={meta}
        minimo={MINIMO}
        maximo={MAXIMO}
        rotulo={`${meta} ${meta === 1 ? "dia" : "dias"} por semana`}
        onMudar={mudar}
        descricaoMenos="Diminuir meta"
        descricaoMais="Aumentar meta"
      />

      <Text style={styles.nota}>
        Vale a partir desta semana. Semanas anteriores mantêm a meta que tinham.
      </Text>
      {erro && <Text style={styles.erro}>{erro}</Text>}
    </View>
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
  nota: {
    fontSize: 13,
    color: "#777",
  },
  erro: {
    color: "#C62828",
  },
});
