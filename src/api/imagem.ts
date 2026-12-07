export const IMAGEM_FALLBACK = "/img/user.png";

function ehUrlDireta(valor: string): boolean {
  return (
    valor.startsWith("blob:") ||
    valor.startsWith("data:") ||
    valor.startsWith("http://") ||
    valor.startsWith("https://") ||
    valor.startsWith("/img/")
  );
}

function obterBaseApi(): string {
  const configurada = (process.env.NEXT_PUBLIC_API_URL ?? "").trim();
  return configurada.replace(/\/+$/, "").replace(/\/api$/i, "");
}

function normalizarCaminho(valor: string): string {
  return valor.startsWith("/") ? valor : `/${valor}`;
}

function idValido(id?: number | null): id is number {
  return typeof id === "number" && Number.isFinite(id) && id > 0;
}

export function resolverUrlImagem(url?: string | null): string | null {
  const limpa = url?.trim();
  if (!limpa) return null;
  if (ehUrlDireta(limpa)) return limpa;

  const baseUrl = obterBaseApi();
  const caminho = normalizarCaminho(limpa);
  return baseUrl ? `${baseUrl}${caminho}` : caminho;
}

export function obterUrlImagemFuncionario(
  url?: string | null,
  funcionarioID?: number | null,
): string {
  const limpa = url?.trim();
  if (limpa && ehUrlDireta(limpa)) return limpa;

  if (idValido(funcionarioID)) {
    const baseUrl = obterBaseApi();
    const caminho = `/api/Funcionario/imagem/${funcionarioID}`;
    return baseUrl ? `${baseUrl}${caminho}` : caminho;
  }

  return resolverUrlImagem(limpa) ?? "";
}

export function obterUrlImagemEquipe(
  imgUrl?: string | null,
  equipeID?: number | null,
): string {
  const limpa = imgUrl?.trim();
  if (limpa && ehUrlDireta(limpa)) return limpa;

  if (idValido(equipeID)) {
    const baseUrl = obterBaseApi();
    const caminho = `/api/Equipe/imagem/${equipeID}`;
    return baseUrl ? `${baseUrl}${caminho}` : caminho;
  }

  return resolverUrlImagem(limpa) ?? IMAGEM_FALLBACK;
}
