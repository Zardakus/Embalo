import type { User } from "@supabase/supabase-js";
import * as WebBrowser from "expo-web-browser";
import { useSQLiteContext } from "expo-sqlite";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { confirmar } from "@/components/confirmar";
import { lerConta, registrarEntrada, registrarSaida, trocarDeConta } from "@/db/conta";
import {
  decidirConta,
  lerRetornoDoLogin,
  normalizarEmail,
  SEM_CONEXAO,
  traduzirErro,
  type ContaNoAparelho,
  type ErroDeAuth,
} from "@/dominio/entrada";
import { cancelarAvisos } from "@/notificacoes/avisos-da-sessao";
import { reagendarLembretes } from "@/notificacoes/lembretes";
import { alcancaSupabase, RETORNO_LOGIN, supabase } from "@/nuvem/supabase";

/** Mensagem de erro em português, ou `null` quando deu certo (ou o usuário desistiu). */
type Resultado = Promise<string | null>;

type ContextoConta = {
  /** Lendo a conta do aparelho; o app ainda não sabe qual tela mostrar. */
  carregando: boolean;
  /** A conta logada neste aparelho, ou `null` (o app só mostra a tela de entrada). */
  conta: ContaNoAparelho | null;
  entrarComGoogle: () => Resultado;
  /** Envia o link de acesso por e-mail; tocar nele no celular abre o app já entrando. */
  enviarLink: (email: string) => Resultado;
  /**
   * Termina a entrada com o link que abriu o app (`embalo://entrar?code=…`), vindo do e-mail
   * ou do Google com o app reaberto do zero. Ignora o link se o login com Google já o espera.
   */
  concluirRetorno: (url: string) => Resultado;
  sair: () => Promise<void>;
};

const Contexto = createContext<ContextoConta | null>(null);

export function useConta(): ContextoConta {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useConta precisa estar dentro do ContaProvider.");
  return contexto;
}

function mensagemDe(erro: unknown): string {
  return traduzirErro((erro ?? {}) as ErroDeAuth);
}

/**
 * Quem está logado no aparelho. O portão do app olha a conta gravada no SQLite, e não a
 * sessão do Supabase: assim, sem internet e com o token vencido, o usuário continua no app.
 */
export function ContaProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [carregando, setCarregando] = useState(true);
  const [conta, setConta] = useState<ContaNoAparelho | null>(null);

  useEffect(() => {
    let ativo = true;
    lerConta(db)
      .then((lida) => {
        if (!ativo) return;
        setConta(lida?.ativa ? lida : null);
        // Saiu sem internet numa versão antiga ou o app fechou no meio: não deixa sessão sobrando.
        if (!lida?.ativa) void supabase.auth.signOut({ scope: "local" });
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [db]);

  // O servidor recusou a renovação (conta apagada, sessão revogada): volta para a entrada.
  // Falha de rede não dispara isso; offline o usuário continua logado.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento !== "SIGNED_OUT") return;
      void registrarSaida(db).then(() => setConta(null));
    });
    return () => data.subscription.unsubscribe();
  }, [db]);

  /** Decide o que fazer com os dados do aparelho e libera o app. Devolve se entrou. */
  const aplicarEntrada = useCallback(
    async (usuario: User): Promise<boolean> => {
      const anterior = await lerConta(db);
      const nova = { userId: usuario.id, email: usuario.email ?? null };
      if (decidirConta(anterior, usuario.id) === "outra") {
        const apagar = await confirmar({
          titulo: "Entrar com outra conta?",
          mensagem: `Este aparelho tem dados de outra conta (${anterior?.email ?? "sem e-mail"}). Entrar apaga esses dados deste aparelho.`,
          acao: "Apagar e entrar",
        });
        if (!apagar) {
          await supabase.auth.signOut({ scope: "local" });
          return false;
        }
        await trocarDeConta(db, nova);
      } else {
        await registrarEntrada(db, nova);
      }
      setConta({ ...nova, ativa: true });
      return true;
    },
    [db],
  );

  /** O navegador do Google está aberto e vai entregar o link de volta por conta própria. */
  const googleAberto = useRef(false);

  const trocarCodigo = useCallback(
    async (url: string): Resultado => {
      try {
        const retorno = lerRetornoDoLogin(url);
        if (retorno === null) return mensagemDe(null);
        if ("erro" in retorno) return retorno.erro;

        // O verificador do PKCE ficou guardado no aparelho quando o login começou.
        const troca = await supabase.auth.exchangeCodeForSession(retorno.code);
        if (troca.error) return mensagemDe(troca.error);
        await aplicarEntrada(troca.data.user);
        return null;
      } catch (erro) {
        return mensagemDe(erro);
      }
    },
    [aplicarEntrada],
  );

  const entrarComGoogle = useCallback(async (): Resultado => {
    try {
      if (!(await alcancaSupabase())) return SEM_CONEXAO;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: RETORNO_LOGIN, skipBrowserRedirect: true },
      });
      if (error) return mensagemDe(error);

      googleAberto.current = true;
      const resultado = await WebBrowser.openAuthSessionAsync(data.url, RETORNO_LOGIN).finally(
        () => {
          googleAberto.current = false;
        },
      );
      if (resultado.type !== "success") return null; // fechou o navegador: nada a fazer
      return await trocarCodigo(resultado.url);
    } catch (erro) {
      return mensagemDe(erro);
    }
  }, [trocarCodigo]);

  const concluirRetorno = useCallback(
    async (url: string): Resultado => (googleAberto.current ? null : trocarCodigo(url)),
    [trocarCodigo],
  );

  const enviarLink = useCallback(async (email: string): Resultado => {
    try {
      // Com PKCE, o verificador fica neste aparelho: o link só funciona aberto nele.
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizarEmail(email),
        options: { shouldCreateUser: true, emailRedirectTo: RETORNO_LOGIN },
      });
      return error ? mensagemDe(error) : null;
    } catch (erro) {
      return mensagemDe(erro);
    }
  }, []);

  /** Sai só deste aparelho (funciona sem internet). Os dados locais ficam. */
  const sair = useCallback(async () => {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    await registrarSaida(db);
    await cancelarAvisos();
    await reagendarLembretes(db); // sem conta ativa, só cancela
    setConta(null);
  }, [db]);

  const valor = useMemo(
    () => ({
      carregando,
      conta,
      entrarComGoogle,
      enviarLink,
      concluirRetorno,
      sair,
    }),
    [carregando, conta, entrarComGoogle, enviarLink, concluirRetorno, sair],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
