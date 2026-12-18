import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { CampoHorario } from "@/components/campo-horario";
import { confirmar } from "@/components/confirmar";
import { SeletorPasso } from "@/components/seletor-passo";
import { definirMetaSemanal, metaSemanalAtual } from "@/db/consistencia";
import { lerAjustesLembretes, salvarAjustesLembretes } from "@/db/lembretes";
import { sessaoEmAndamento } from "@/db/sessoes";
import { validarAjustes, type AjustesLembretes, type Horario } from "@/dominio/lembretes";
import { useConta } from "@/hooks/use-conta";
import { notificacoesPermitidas, pedirPermissao } from "@/notificacoes/avisos-da-sessao";
import { reagendarLembretes } from "@/notificacoes/lembretes";

const MINIMO = 1;
const MAXIMO = 7;
const DIAS_DA_SEMANA = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

export default function Ajustes() {
  const db = useSQLiteContext();
  const { conta, sair } = useConta();
  const [saindo, setSaindo] = useState(false);
  const [meta, setMeta] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [lembretes, setLembretes] = useState<AjustesLembretes | null>(null);
  const [erroLembretes, setErroLembretes] = useState<string | null>(null);
  const [permitido, setPermitido] = useState(true);
  /** O usuário tentou ligar e a permissão foi negada. */
  const [negou, setNegou] = useState(false);

  useEffect(() => {
    let ativo = true;
    Promise.all([metaSemanalAtual(db), lerAjustesLembretes(db), notificacoesPermitidas()]).then(
      ([atual, ajustes, permissao]) => {
        if (!ativo) return;
        setMeta(atual);
        setLembretes(ajustes);
        setPermitido(permissao);
      },
    );
    // Quem volta das configurações do Android pode ter dado a permissão lá.
    const assinatura = AppState.addEventListener("change", (estado) => {
      if (estado === "active") {
        notificacoesPermitidas().then((permissao) => {
          if (!ativo) return;
          setPermitido(permissao);
          if (permissao) setNegou(false);
        });
      }
    });
    return () => {
      ativo = false;
      assinatura.remove();
    };
  }, [db]);

  if (meta === null || lembretes === null) {
    return null;
  }

  const atuais = lembretes;

  async function mudar(nova: number) {
    if (nova < MINIMO || nova > MAXIMO) return;
    const anterior = meta;
    setMeta(nova);
    setErro(null);
    try {
      await definirMetaSemanal(db, nova);
      void reagendarLembretes(db);
    } catch {
      setMeta(anterior);
      setErro("Não foi possível salvar a meta. Tente de novo.");
    }
  }

  async function salvarLembretes(novos: AjustesLembretes) {
    try {
      validarAjustes(novos);
    } catch (falha) {
      setErroLembretes(falha instanceof Error ? falha.message : "Horário inválido.");
      return;
    }
    setLembretes(novos);
    setErroLembretes(null);
    try {
      await salvarAjustesLembretes(db, novos);
      void reagendarLembretes(db);
    } catch {
      setLembretes(atuais);
      setErroLembretes("Não foi possível salvar os lembretes. Tente de novo.");
    }
  }

  async function ligarLembretes(ligar: boolean) {
    if (!ligar) {
      await salvarLembretes({ ...atuais, ativo: false });
      return;
    }
    const permissao = await pedirPermissao();
    setPermitido(permissao);
    setNegou(!permissao);
    if (permissao) await salvarLembretes({ ...atuais, ativo: true });
  }

  async function sairDaConta() {
    if ((await sessaoEmAndamento(db)) !== null) {
      Alert.alert("Sessão em andamento", "Encerre a sessão antes de sair da conta.");
      return;
    }
    const sim = await confirmar({
      titulo: "Sair da conta?",
      mensagem:
        "Seus dados continuam neste aparelho e os lembretes param. Para entrar de novo, é preciso internet.",
      acao: "Sair",
    });
    if (!sim) return;
    setSaindo(true);
    try {
      await sair();
    } catch {
      setSaindo(false);
      Alert.alert("Não foi possível sair", "Tente de novo.");
    }
  }

  function mudarHorarioDoDia(indice: number, horario: Horario) {
    const horarios = [...(atuais.horariosPorDia ?? Array(7).fill(atuais.horarioPadrao))];
    horarios[indice] = horario;
    void salvarLembretes({ ...atuais, horariosPorDia: horarios });
  }

  return (
    <ScrollView contentContainerStyle={styles.conteudo}>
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

      <Text style={[styles.titulo, styles.secao]}>Lembretes</Text>
      <Chave
        rotulo="Lembrete diário"
        valor={atuais.ativo && permitido}
        onMudar={ligarLembretes}
      />
      <Text style={styles.explicacao}>
        Uma notificação por dia com a trilha do dia e o botão “Começar 5 min”. Não chega se você
        já estudou no dia. Para avisar no horário, o Embalo precisa de permissão para
        notificações.
      </Text>

      {!permitido && (atuais.ativo || negou) && (
        <View style={styles.aviso}>
          <Text style={styles.avisoTexto}>
            Sem permissão, o Android não mostra os lembretes. Ative as notificações do Embalo nas
            configurações do aparelho.
          </Text>
          <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()}>
            <Text style={styles.link}>Abrir configurações</Text>
          </Pressable>
        </View>
      )}

      {atuais.ativo && permitido && (
        <>
          {atuais.horariosPorDia === null ? (
            <CampoHorario
              rotulo="Horário"
              horario={atuais.horarioPadrao}
              onMudar={(horario) => void salvarLembretes({ ...atuais, horarioPadrao: horario })}
            />
          ) : (
            DIAS_DA_SEMANA.map((dia, indice) => (
              <CampoHorario
                key={dia}
                rotulo={dia}
                horario={atuais.horariosPorDia?.[indice] ?? atuais.horarioPadrao}
                onMudar={(horario) => mudarHorarioDoDia(indice, horario)}
              />
            ))
          )}
          <Chave
            rotulo="Horário diferente por dia"
            valor={atuais.horariosPorDia !== null}
            onMudar={(porDia) =>
              void salvarLembretes({
                ...atuais,
                horariosPorDia: porDia ? Array(7).fill(atuais.horarioPadrao) : null,
              })
            }
          />

          <Chave
            rotulo="Última chance à noite"
            valor={atuais.ultimaChanceAtiva}
            onMudar={(ligada) => void salvarLembretes({ ...atuais, ultimaChanceAtiva: ligada })}
          />
          {atuais.ultimaChanceAtiva && (
            <>
              <CampoHorario
                rotulo="Horário da última chance"
                horario={atuais.ultimaChanceHorario}
                onMudar={(horario) =>
                  void salvarLembretes({ ...atuais, ultimaChanceHorario: horario })
                }
              />
              <Text style={styles.nota}>
                Só chega se você ainda não estudou no dia e se vier pelo menos 30 minutos depois
                do lembrete.
              </Text>
            </>
          )}
          <Text style={styles.nota}>Horários de 05:00 a 23:59.</Text>
        </>
      )}
      {erroLembretes && <Text style={styles.erro}>{erroLembretes}</Text>}

      <Text style={[styles.titulo, styles.secao]}>Conta</Text>
      {conta?.email && <Text style={styles.explicacao}>Entrou como {conta.email}</Text>}
      <Pressable
        accessibilityRole="button"
        onPress={sairDaConta}
        disabled={saindo}
        style={({ pressed }) => [styles.botaoSair, (pressed || saindo) && styles.pressionado]}
      >
        <Text style={styles.botaoSairTexto}>Sair da conta</Text>
      </Pressable>
    </ScrollView>
  );
}

function Chave({
  rotulo,
  valor,
  onMudar,
}: {
  rotulo: string;
  valor: boolean;
  onMudar: (valor: boolean) => void;
}) {
  return (
    <View style={styles.chave}>
      <Text style={styles.chaveRotulo}>{rotulo}</Text>
      <Switch accessibilityLabel={rotulo} value={valor} onValueChange={onMudar} />
    </View>
  );
}

const styles = StyleSheet.create({
  conteudo: {
    padding: 24,
    gap: 12,
  },
  titulo: {
    fontSize: 20,
    fontWeight: "700",
  },
  secao: {
    marginTop: 24,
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
  chave: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
  },
  chaveRotulo: {
    fontSize: 16,
    flexShrink: 1,
  },
  aviso: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#FFF4E5",
    gap: 8,
  },
  avisoTexto: {
    color: "#333",
  },
  link: {
    paddingVertical: 4,
    fontSize: 16,
    color: "#208AEF",
  },
  botaoSair: {
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#C62828",
  },
  botaoSairTexto: {
    fontSize: 16,
    fontWeight: "600",
    color: "#C62828",
  },
  pressionado: {
    opacity: 0.6,
  },
});
