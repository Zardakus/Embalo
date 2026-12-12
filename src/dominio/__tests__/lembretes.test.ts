import {
  AJUSTES_PADRAO,
  horarioDeMinutos,
  horarioDoDia,
  horarioValido,
  minutosDoHorario,
  planejarLembretes,
  validarAjustes,
  type AjustesLembretes,
} from "../lembretes";
import type { DadosDoPlano, SessaoDaTrilha } from "../plano-do-dia";
import type { ItemParaPlano, TrilhaParaPlano } from "../progresso";

// Datas no fuso local. Hoje é quarta, 02/12/2026; a semana começou na segunda, 30/11.
const local = (mes: number, dia: number, hora = 10, minuto = 0) =>
  new Date(2026, mes - 1, dia, hora, minuto);
const agora = local(12, 2, 10);

const trilha = (id: string, nome: string, frequenciaSemanal = 3, criadaEm = "2026-11-01") =>
  ({ id, nome, frequenciaSemanal, criadaEm: `${criadaEm}T00:00:00.000Z` }) satisfies TrilhaParaPlano;
const item = (id: string, trilhaId: string, titulo: string): ItemParaPlano => ({
  id,
  trilhaId,
  titulo,
  posicao: 0,
  concluidoManual: null,
});
const sessao = (inicio: Date, minutos = 10, trilhaId = "ingles"): SessaoDaTrilha => ({
  trilhaId,
  inicio,
  duracaoSeg: minutos * 60,
});

const ingles = trilha("ingles", "Inglês");
const estudo = (sessoes: SessaoDaTrilha[] = []): DadosDoPlano => ({
  trilhas: [ingles],
  itens: [item("l5", "ingles", "Lição 5")],
  idsConcluidosEmSessao: new Set(),
  sessoes,
});
const ligado: AjustesLembretes = { ...AJUSTES_PADRAO, ativo: true };

const planejar = ({
  ajustes = ligado,
  quando = agora,
  dados = estudo(),
  sessaoAberta = false,
}: {
  ajustes?: AjustesLembretes;
  quando?: Date;
  dados?: DadosDoPlano;
  sessaoAberta?: boolean;
} = {}) => planejarLembretes({ ajustes, agora: quando, estudo: dados, sessaoAberta });

const ids = (lembretes: ReturnType<typeof planejar>) => lembretes.map((l) => l.id);

describe("horários", () => {
  it("converte HH:MM em minutos e de volta", () => {
    expect(minutosDoHorario("19:30")).toBe(19 * 60 + 30);
    expect(minutosDoHorario("7:00")).toBeNull();
    expect(minutosDoHorario("24:00")).toBeNull();
    expect(horarioDeMinutos(9 * 60 + 5)).toBe("09:05");
  });

  it("aceita de 05:00 a 23:59, por causa da virada do dia às 4h", () => {
    expect(horarioValido("05:00")).toBe(true);
    expect(horarioValido("23:59")).toBe(true);
    expect(horarioValido("04:59")).toBe(false);
    expect(horarioValido("00:30")).toBe(false);
  });

  it("valida os ajustes", () => {
    expect(() => validarAjustes(ligado)).not.toThrow();
    expect(() => validarAjustes({ ...ligado, horarioPadrao: "03:00" })).toThrow("05:00");
    expect(() =>
      validarAjustes({ ...ligado, horariosPorDia: ["07:00", "07:00", "07:00"] }),
    ).toThrow("cada dia");
  });

  it("usa o horário do dia da semana quando há um", () => {
    const porDia = { ...ligado, horariosPorDia: ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00"] };
    expect(horarioDoDia(porDia, "2026-11-30")).toBe("07:00"); // segunda
    expect(horarioDoDia(porDia, "2026-12-06")).toBe("13:00"); // domingo
    expect(horarioDoDia(ligado, "2026-12-06")).toBe("19:00");
  });
});

describe("planejarLembretes", () => {
  it("desligado, não agenda nada", () => {
    expect(planejar({ ajustes: AJUSTES_PADRAO })).toEqual([]);
  });

  it("agenda 14 dias no horário padrão, com a trilha e o item do dia", () => {
    const lembretes = planejar();

    expect(lembretes).toHaveLength(14);
    expect(lembretes[0]).toEqual({
      id: "lembrete-2026-12-02",
      tipo: "lembrete",
      instante: local(12, 2, 19),
      trilhaId: "ingles",
      itemId: "l5",
      titulo: "Inglês · Lição 5",
      corpo: "Comece com 5 minutos: já conta o dia.",
    });
    expect(lembretes[13].id).toBe("lembrete-2026-12-15");
  });

  it("não agenda o horário de hoje que já passou", () => {
    const lembretes = planejar({ quando: local(12, 2, 19, 0) });
    expect(lembretes[0].id).toBe("lembrete-2026-12-03");
    expect(lembretes).toHaveLength(13);
  });

  it("usa o horário de cada dia da semana", () => {
    const ajustes = {
      ...ligado,
      horariosPorDia: ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00"],
    };
    // Quarta às 09:00 já passou (agora são 10:00).
    const [quinta, sexta] = planejar({ ajustes });
    expect(quinta.instante).toEqual(local(12, 3, 10));
    expect(sexta.instante).toEqual(local(12, 4, 11));
  });

  it("hoje com sessão válida: sem lembrete nem última chance hoje", () => {
    const ajustes = { ...ligado, ultimaChanceAtiva: true };
    const lembretes = planejar({ ajustes, dados: estudo([sessao(local(12, 2, 8))]) });
    expect(ids(lembretes).slice(0, 2)).toEqual(["lembrete-2026-12-03", "ultima-chance-2026-12-03"]);
  });

  it("sessão curta não conta: o lembrete de hoje continua", () => {
    const lembretes = planejar({ dados: estudo([sessao(local(12, 2, 8), 4)]) });
    expect(lembretes[0].id).toBe("lembrete-2026-12-02");
  });

  it("com sessão aberta, tira o lembrete de hoje", () => {
    expect(planejar({ sessaoAberta: true })[0].id).toBe("lembrete-2026-12-03");
  });

  it("às 2h o dia de estudo ainda é o anterior: estudar à 1h não tira o lembrete do dia novo", () => {
    const quintaAs2h = local(12, 3, 2);
    const lembretes = planejar({ quando: quintaAs2h, dados: estudo([sessao(local(12, 3, 1))]) });
    expect(lembretes[0]).toMatchObject({ id: "lembrete-2026-12-03", instante: local(12, 3, 19) });
  });

  it("última chance à noite, com texto próprio", () => {
    const lembretes = planejar({ ajustes: { ...ligado, ultimaChanceAtiva: true } });

    expect(lembretes).toHaveLength(28);
    expect(lembretes[1]).toMatchObject({
      id: "ultima-chance-2026-12-02",
      tipo: "ultima-chance",
      instante: local(12, 2, 21, 30),
      titulo: "Última chance hoje",
      corpo: "Inglês · Lição 5: 5 minutos ainda contam o dia.",
    });
  });

  it("última chance só com 30 min ou mais depois do lembrete do dia", () => {
    const comFolga = { ...ligado, ultimaChanceAtiva: true, horarioPadrao: "21:00" };
    const semFolga = { ...comFolga, horarioPadrao: "21:10" };
    expect(planejar({ ajustes: comFolga })).toHaveLength(28);
    expect(ids(planejar({ ajustes: semFolga })).some((id) => id.startsWith("ultima-chance"))).toBe(
      false,
    );
  });

  it("sem trilha com item pendente, não agenda nada", () => {
    expect(planejar({ dados: { ...estudo(), trilhas: [], itens: [] } })).toEqual([]);
    expect(planejar({ dados: { ...estudo(), idsConcluidosEmSessao: new Set(["l5"]) } })).toEqual(
      [],
    );
  });

  it("o texto segue a trilha do dia de cada data, que muda na semana seguinte", () => {
    const pos = trilha("pos", "Pós", 2, "2026-11-10");
    const dados: DadosDoPlano = {
      trilhas: [ingles, pos],
      itens: [item("l5", "ingles", "Lição 5"), item("a1", "pos", "Aula 1")],
      idsConcluidosEmSessao: new Set(),
      // Inglês já teve 2 dias nesta semana (déficit 1); Pós, nenhum (déficit 2).
      sessoes: [sessao(local(11, 30)), sessao(local(12, 1))],
    };

    const porId = new Map(planejar({ dados }).map((l) => [l.id, l.titulo]));

    expect(porId.get("lembrete-2026-12-06")).toBe("Pós · Aula 1"); // domingo
    expect(porId.get("lembrete-2026-12-07")).toBe("Inglês · Lição 5"); // segunda: semana nova
  });
});
