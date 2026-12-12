import { SeletorPasso } from "@/components/seletor-passo";
import { META_MAXIMA, META_MINIMA, PASSO_META } from "@/db/trilhas";

/** Meta suave por sessão: "Sem meta" ou de ~5 a ~120 min, de 5 em 5. */
export function SeletorMeta({
  minutos,
  onMudar,
}: {
  minutos: number | null;
  onMudar: (minutos: number | null) => void;
}) {
  // No seletor, 0 representa "Sem meta".
  return (
    <SeletorPasso
      valor={minutos ?? 0}
      minimo={0}
      maximo={META_MAXIMA}
      passo={PASSO_META}
      rotulo={minutos === null ? "Sem meta" : `~${minutos} min`}
      onMudar={(valor) => onMudar(valor < META_MINIMA ? null : valor)}
      descricaoMenos="Diminuir meta"
      descricaoMais="Aumentar meta"
    />
  );
}
