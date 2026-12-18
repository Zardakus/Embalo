import { ehRetornoDoLogin } from "@/dominio/entrada";

/**
 * Links que abrem o app. A volta do login (`embalo://entrar?code=…`, do Google ou do link no
 * e-mail) é tratada pela tela de entrada; com o app aberto, o roteador não mexe na tela.
 * Se o app abriu do zero pelo link, o roteador leva à tela de entrada com o link.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  try {
    if (ehRetornoDoLogin(path)) return initial ? path : null;
    return path;
  } catch {
    return path;
  }
}
