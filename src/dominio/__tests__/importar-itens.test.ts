import { importarItens } from "../importar-itens";

describe("importarItens", () => {
  it("transforma cada linha em um item, na ordem", () => {
    expect(importarItens("Lição 1\nLição 2\nLição 3")).toEqual([
      "Lição 1",
      "Lição 2",
      "Lição 3",
    ]);
  });

  it("devolve lista vazia para texto vazio", () => {
    expect(importarItens("")).toEqual([]);
  });

  it("devolve lista vazia quando só há espaços e linhas em branco", () => {
    expect(importarItens("   \n\n \t \r\n")).toEqual([]);
  });

  it("ignora linhas vazias no meio e nas pontas", () => {
    expect(importarItens("\n\nAula 1\n\n\nAula 2\n\n")).toEqual([
      "Aula 1",
      "Aula 2",
    ]);
  });

  it("apara espaços e tabulações nas pontas de cada linha", () => {
    expect(importarItens("  Aula 1  \n\tAula 2\t")).toEqual([
      "Aula 1",
      "Aula 2",
    ]);
  });

  it("preserva espaços internos", () => {
    expect(importarItens("Unit 1 -  Present simple")).toEqual([
      "Unit 1 -  Present simple",
    ]);
  });

  it("aceita quebras \\r\\n, \\n e \\r misturadas", () => {
    expect(importarItens("A\r\nB\nC\rD")).toEqual(["A", "B", "C", "D"]);
  });

  it("mantém linhas repetidas", () => {
    expect(importarItens("Revisão\nRevisão")).toEqual(["Revisão", "Revisão"]);
  });
});
