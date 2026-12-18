import {
  decidirConta,
  ehRetornoDoLogin,
  emailValido,
  lerRetornoDoLogin,
  normalizarEmail,
  SEM_CONEXAO,
  segundosParaReenviar,
  traduzirErro,
} from "../entrada";

describe("e-mail e reenvio do link", () => {
  it("aceita e-mail com espaços e maiúsculas, normalizando", () => {
    expect(emailValido("  Ana@Exemplo.com ")).toBe(true);
    expect(normalizarEmail("  Ana@Exemplo.com ")).toBe("ana@exemplo.com");
  });

  it("recusa e-mail sem @ ou sem domínio", () => {
    expect(emailValido("ana")).toBe(false);
    expect(emailValido("ana@")).toBe(false);
    expect(emailValido("ana@exemplo")).toBe(false);
    expect(emailValido("")).toBe(false);
  });

  it("conta 60 s até poder reenviar o link", () => {
    const enviado = new Date("2026-12-12T10:00:00");
    expect(segundosParaReenviar(enviado, new Date("2026-12-12T10:00:00"))).toBe(60);
    expect(segundosParaReenviar(enviado, new Date("2026-12-12T10:00:45"))).toBe(15);
    expect(segundosParaReenviar(enviado, new Date("2026-12-12T10:02:00"))).toBe(0);
  });
});

describe("retorno do login (Google ou link no e-mail)", () => {
  it("lê o código do PKCE na query", () => {
    expect(lerRetornoDoLogin("embalo://entrar?code=abc-123")).toEqual({ code: "abc-123" });
    expect(lerRetornoDoLogin("exp+embalo://entrar?code=abc")).toEqual({ code: "abc" });
  });

  it("traduz erro vindo no fragmento", () => {
    expect(
      lerRetornoDoLogin(
        "embalo://entrar#error=server_error&error_code=flow_state_expired&error_description=Flow+expired",
      ),
    ).toEqual({ erro: "O login demorou demais. Tente entrar de novo." });
  });

  it("link do e-mail vencido pede um novo link", () => {
    expect(
      lerRetornoDoLogin(
        "embalo://entrar#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
      ),
    ).toEqual({ erro: "Link inválido ou vencido. Peça um novo link." });
  });

  it("trata o cancelamento no Google como login cancelado", () => {
    expect(
      lerRetornoDoLogin("embalo://entrar?error=access_denied&error_description=denied"),
    ).toEqual({ erro: "Login cancelado." });
  });

  it("sem código nem erro, não devolve nada", () => {
    expect(lerRetornoDoLogin("embalo://entrar")).toBeNull();
  });

  it("reconhece o link de volta do login, e só ele", () => {
    expect(ehRetornoDoLogin("embalo://entrar?code=abc")).toBe(true);
    expect(ehRetornoDoLogin("/entrar?code=abc")).toBe(true);
    expect(ehRetornoDoLogin("embalo://entrar#error=access_denied")).toBe(true);
    expect(ehRetornoDoLogin("embalo://entrar")).toBe(false);
    expect(ehRetornoDoLogin("embalo://sessao?code=abc")).toBe(false);
    expect(ehRetornoDoLogin("/trilhas/entrar?code=abc")).toBe(false);
  });
});

describe("mensagens de erro", () => {
  it("falha de rede vira aviso de conexão", () => {
    expect(traduzirErro({ name: "AuthRetryableFetchError", message: "x", status: 0 })).toBe(
      SEM_CONEXAO,
    );
    expect(traduzirErro({ message: "Network request failed" })).toBe(SEM_CONEXAO);
  });

  it("link vencido e limite de envio", () => {
    expect(traduzirErro({ code: "otp_expired", message: "Token has expired or is invalid" })).toBe(
      "Link inválido ou vencido. Peça um novo link.",
    );
    expect(traduzirErro({ code: "over_email_send_rate_limit" })).toMatch(/Muitas tentativas/);
  });

  it("erro desconhecido vira mensagem genérica em português", () => {
    expect(traduzirErro({ message: "Something odd" })).toBe(
      "Não foi possível entrar agora. Tente de novo em instantes.",
    );
  });
});

describe("troca de conta no aparelho", () => {
  const anterior = { userId: "u1", email: "ana@exemplo.com", ativa: false };

  it("aparelho sem conta: primeira, os dados locais ficam", () => {
    expect(decidirConta(null, "u1")).toBe("primeira");
  });

  it("a mesma conta volta: tudo continua", () => {
    expect(decidirConta(anterior, "u1")).toBe("mesma");
  });

  it("outra conta: os dados da anterior saem", () => {
    expect(decidirConta(anterior, "u2")).toBe("outra");
  });
});
