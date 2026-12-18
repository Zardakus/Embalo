/** Regras puras da tela de entrada e da troca de conta no aparelho. */

/** Espera mínima entre dois envios de link para o mesmo e-mail (limite do Supabase). */
export const REENVIO_LINK_SEG = 60;

export const SEM_CONEXAO =
  "Sem conexão. Para entrar pela primeira vez, o Embalo precisa de internet.";

const ERRO_GENERICO = "Não foi possível entrar agora. Tente de novo em instantes.";

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizarEmail(email));
}

export function segundosParaReenviar(enviadoEm: Date, agora: Date): number {
  const passados = Math.floor((agora.getTime() - enviadoEm.getTime()) / 1000);
  return Math.max(0, REENVIO_LINK_SEG - passados);
}

/**
 * Se um link que abriu o app é a volta do login (`embalo://entrar?code=…`), vinda do Google
 * ou do link no e-mail. A tela de entrada trata esse link; o roteador não deve navegar com ele.
 */
export function ehRetornoDoLogin(caminho: string): boolean {
  return (
    /^(?:[a-z][a-z0-9+.-]*:\/\/)?\/?entrar(?:[?#]|$)/i.test(caminho) &&
    /[?#&](?:code|error)=/.test(caminho)
  );
}

export type RetornoDoLogin = { code: string } | { erro: string } | null;

/**
 * Lê a URL de volta do login (`embalo://entrar?code=…`), do Google ou do link no e-mail.
 * Com PKCE o código vem na query; erros podem vir na query ou no fragmento.
 */
export function lerRetornoDoLogin(url: string): RetornoDoLogin {
  const [semFragmento, fragmento = ""] = url.split("#", 2);
  const query = semFragmento.includes("?") ? semFragmento.slice(semFragmento.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  new URLSearchParams(fragmento).forEach((valor, chave) => {
    if (!params.has(chave)) params.set(chave, valor);
  });

  const erro = params.get("error_description") ?? params.get("error");
  if (erro) {
    return { erro: traduzirErroDeRetorno(params.get("error_code") ?? params.get("error"), erro) };
  }
  const code = params.get("code");
  return code ? { code } : null;
}

function traduzirErroDeRetorno(codigo: string | null, descricao: string): string {
  if (codigo === "access_denied") return "Login cancelado.";
  return traduzirErro({ code: codigo ?? undefined, message: descricao });
}

export type ErroDeAuth = { code?: string; message?: string; status?: number; name?: string };

/** Mensagem em português para um erro do Supabase Auth ou da rede. */
export function traduzirErro(erro: ErroDeAuth): string {
  const mensagem = erro.message ?? "";
  if (
    erro.name === "AuthRetryableFetchError" ||
    /network request failed|failed to fetch|network/i.test(mensagem)
  ) {
    return SEM_CONEXAO;
  }
  switch (erro.code) {
    case "otp_expired":
      return "Link inválido ou vencido. Peça um novo link.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas. Espere um pouco e tente de novo.";
    case "email_address_invalid":
    case "validation_failed":
      return "Confira o e-mail digitado.";
    case "signup_disabled":
    case "email_provider_disabled":
    case "provider_disabled":
      return "Essa forma de entrar está desativada no momento.";
    case "flow_state_expired":
    case "flow_state_not_found":
    case "bad_code_verifier":
      return "O login demorou demais. Tente entrar de novo.";
    default:
      break;
  }
  if (/token has expired|invalid/i.test(mensagem) && /otp|token/i.test(mensagem)) {
    return "Link inválido ou vencido. Peça um novo link.";
  }
  if (/rate limit/i.test(mensagem)) {
    return "Muitas tentativas. Espere um pouco e tente de novo.";
  }
  return ERRO_GENERICO;
}

/** Conta registrada no aparelho: a última que entrou, ainda logada ou não. */
export type ContaNoAparelho = { userId: string; email: string | null; ativa: boolean };

/**
 * O que fazer com os dados locais quando alguém entra:
 * - `primeira`: o aparelho nunca teve conta; os dados que já existem ficam com ela;
 * - `mesma`: a mesma conta voltou; tudo continua;
 * - `outra`: outra conta; os dados da anterior precisam sair do aparelho.
 */
export function decidirConta(
  anterior: ContaNoAparelho | null,
  novoUserId: string,
): "primeira" | "mesma" | "outra" {
  if (!anterior) return "primeira";
  return anterior.userId === novoUserId ? "mesma" : "outra";
}
