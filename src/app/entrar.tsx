import * as Linking from "expo-linking";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  ehRetornoDoLogin,
  emailValido,
  normalizarEmail,
  segundosParaReenviar,
} from "@/dominio/entrada";
import { useAgora } from "@/hooks/use-agora";
import { useConta } from "@/hooks/use-conta";
import { RETORNO_LOGIN, supabaseConfigurado } from "@/nuvem/supabase";

type Etapa = { tipo: "email" } | { tipo: "link-enviado"; email: string; enviadoEm: Date };

/** Única tela sem login: entrar com Google ou com um link enviado por e-mail. */
export default function Entrar() {
  const { entrarComGoogle, enviarLink, concluirRetorno } = useConta();
  const params = useLocalSearchParams<{ code?: string; error?: string }>();
  const [etapa, setEtapa] = useState<Etapa>({ tipo: "email" });
  const [email, setEmail] = useState("");
  const [ocupado, setOcupado] = useState<"google" | "enviar" | "entrando" | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const agora = useAgora(etapa.tipo === "link-enviado");
  const retornoInicialTratado = useRef(false);

  const concluir = useCallback(
    async (url: string) => {
      setErro(null);
      setOcupado((atual) => atual ?? "entrando");
      const mensagem = await concluirRetorno(url);
      setErro(mensagem);
      setOcupado((atual) => (atual === "entrando" ? null : atual));
    },
    [concluirRetorno],
  );

  // O link do e-mail (ou a volta do Google) chegou com o app aberto nesta tela.
  useEffect(() => {
    const assinatura = Linking.addEventListener("url", ({ url }) => {
      if (ehRetornoDoLogin(url)) void concluir(url);
    });
    return () => assinatura.remove();
  }, [concluir]);

  // O app abriu do zero pelo link: termina a entrada com o que veio nele.
  useEffect(() => {
    if (retornoInicialTratado.current || (!params.code && !params.error)) return;
    retornoInicialTratado.current = true;
    const query = new URLSearchParams(
      Object.entries(params).filter((par): par is [string, string] => typeof par[1] === "string"),
    );
    void concluir(`${RETORNO_LOGIN}?${query}`);
  }, [params, concluir]);

  async function google() {
    setErro(null);
    setOcupado("google");
    const mensagem = await entrarComGoogle();
    setErro(mensagem);
    setOcupado(null);
  }

  async function receberLink(destino: string) {
    if (!emailValido(destino)) {
      setErro("Confira o e-mail digitado.");
      return;
    }
    setErro(null);
    setOcupado("enviar");
    const mensagem = await enviarLink(destino);
    setOcupado(null);
    if (mensagem) {
      setErro(mensagem);
      return;
    }
    setEtapa({ tipo: "link-enviado", email: normalizarEmail(destino), enviadoEm: new Date() });
  }

  const espera =
    etapa.tipo === "link-enviado" ? segundosParaReenviar(etapa.enviadoEm, agora) : 0;

  return (
    <KeyboardAvoidingView
      style={styles.tela}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={styles.marca}>Embalo</Text>
        <Text style={styles.subtitulo}>Comece com 5 minutos. Mantenha a semana.</Text>

        {!supabaseConfigurado && (
          <Text style={styles.erro}>
            Supabase não configurado: crie o .env.local com as chaves (veja o README).
          </Text>
        )}

        {etapa.tipo === "email" ? (
          <>
            <Botao
              titulo="Entrar com Google"
              onPress={google}
              carregando={ocupado === "google"}
              desabilitado={ocupado !== null}
            />

            <View style={styles.divisor}>
              <View style={styles.linha} />
              <Text style={styles.ou}>ou</Text>
              <View style={styles.linha} />
            </View>

            <Text style={styles.rotulo}>E-mail</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="voce@exemplo.com"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={() => receberLink(email)}
              style={styles.campo}
            />
            <Botao
              titulo="Receber link de acesso"
              secundario
              onPress={() => receberLink(email)}
              carregando={ocupado === "enviar"}
              desabilitado={ocupado !== null}
            />
            <Text style={styles.nota}>
              Enviamos um link para o seu e-mail. Serve para criar a conta ou entrar nela.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.explicacao}>
              Enviamos um link para {etapa.email}. Abra o e-mail neste celular e toque em “Sign
              in”: o Embalo abre já entrando.
            </Text>
            {ocupado === "entrando" ? (
              <ActivityIndicator size="large" accessibilityLabel="Entrando" />
            ) : (
              <View style={styles.acoes}>
                <Pressable
                  accessibilityRole="button"
                  disabled={espera > 0 || ocupado !== null}
                  onPress={() => receberLink(etapa.email)}
                >
                  <Text
                    style={[styles.link, (espera > 0 || ocupado !== null) && styles.linkInativo]}
                  >
                    {espera > 0 ? `Reenviar link em ${espera} s` : "Reenviar link"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={ocupado !== null}
                  onPress={() => {
                    setErro(null);
                    setEtapa({ tipo: "email" });
                  }}
                >
                  <Text style={styles.link}>Trocar e-mail</Text>
                </Pressable>
              </View>
            )}
            <Text style={styles.nota}>
              O e-mail chega em inglês, de Supabase Auth. Não chegou? Veja a caixa de spam. Se
              pedir outro link, use o mais recente.
            </Text>
          </>
        )}

        {erro && <Text style={styles.erro}>{erro}</Text>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Botao({
  titulo,
  onPress,
  carregando,
  desabilitado,
  secundario = false,
}: {
  titulo: string;
  onPress: () => void;
  carregando: boolean;
  desabilitado: boolean;
  secundario?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desabilitado, busy: carregando }}
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        secundario && styles.botaoSecundario,
        (pressed || desabilitado) && styles.pressionado,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={secundario ? "#208AEF" : "#FFF"} />
      ) : (
        <Text style={[styles.botaoTexto, secundario && styles.botaoTextoSecundario]}>
          {titulo}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
  },
  conteudo: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  marca: {
    fontSize: 36,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitulo: {
    marginBottom: 24,
    fontSize: 16,
    textAlign: "center",
    color: "#555",
  },
  explicacao: {
    fontSize: 16,
    color: "#333",
  },
  rotulo: {
    fontSize: 15,
    fontWeight: "600",
  },
  campo: {
    borderWidth: 1,
    borderColor: "#C8CDD3",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  botao: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#208AEF",
  },
  botaoSecundario: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#208AEF",
  },
  pressionado: {
    opacity: 0.6,
  },
  botaoTexto: {
    color: "#FFF",
    fontSize: 17,
    fontWeight: "700",
  },
  botaoTextoSecundario: {
    color: "#208AEF",
  },
  divisor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 12,
  },
  linha: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#C8CDD3",
  },
  ou: {
    color: "#777",
  },
  acoes: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  link: {
    paddingVertical: 12,
    fontSize: 16,
    color: "#208AEF",
  },
  linkInativo: {
    color: "#999",
  },
  nota: {
    fontSize: 13,
    color: "#777",
  },
  erro: {
    color: "#C62828",
  },
});
