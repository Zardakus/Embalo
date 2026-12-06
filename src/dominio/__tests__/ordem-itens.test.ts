import { moverNaOrdem } from "../ordem-itens";

describe("moverNaOrdem", () => {
  const ids = ["a", "b", "c"];

  it("troca com o vizinho de cima ou de baixo", () => {
    expect(moverNaOrdem(ids, "b", -1)).toEqual(["b", "a", "c"]);
    expect(moverNaOrdem(ids, "b", 1)).toEqual(["a", "c", "b"]);
  });

  it("não altera a lista recebida", () => {
    moverNaOrdem(ids, "a", 1);
    expect(ids).toEqual(["a", "b", "c"]);
  });

  it("devolve null na ponta", () => {
    expect(moverNaOrdem(ids, "a", -1)).toBeNull();
    expect(moverNaOrdem(ids, "c", 1)).toBeNull();
  });

  it("devolve null para item que não está na lista", () => {
    expect(moverNaOrdem(ids, "x", 1)).toBeNull();
  });
});
