import axios from "axios";
import { toastErro } from "@/utils/toast";

export type ErrosDeCampo = Record<string, string>;

function ehConteudoHtml(texto: string): boolean {
  return /^\s*</.test(texto);
}

function extrairErrosValidation(errors: unknown): string | null {
  if (!errors || typeof errors !== "object") return null;

  const mensagens = Object.values(errors as Record<string, unknown>)
    .flatMap((val) => (Array.isArray(val) ? val : [val]))
    .filter((msg): msg is string => typeof msg === "string" && msg.length > 0);

  return mensagens.length > 0 ? mensagens.join(" | ") : null;
}

export const DomainException = (
  error: unknown,
  fallbackMessage = "Ocorreu um erro inesperado.",
): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data === "string" && data && !ehConteudoHtml(data)) return data;
    if (data && typeof data === "object") {
      const obj = data as Record<string, unknown>;
      if (typeof obj.mensagem === "string" && obj.mensagem) return obj.mensagem;
      if (typeof obj.message === "string" && obj.message) return obj.message;

      const errosValidacao = extrairErrosValidation(obj.errors);
      if (errosValidacao) return errosValidacao;

      if (typeof obj.detail === "string" && obj.detail) return obj.detail;
      if (typeof obj.title === "string" && obj.title) return obj.title;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string" && error && !ehConteudoHtml(error)) {
    return error;
  }

  return fallbackMessage;
};

const CHAVES_BLOCOS_ERRO = [
  "errors",
  "erros",
  "validations",
  "validacoes",
  "fieldErrors",
] as const;

function normalizarMensagens(valor: unknown): string[] {
  if (typeof valor === "string") {
    return valor.trim() ? [valor.trim()] : [];
  }

  if (Array.isArray(valor)) {
    return valor.flatMap(normalizarMensagens);
  }

  if (valor && typeof valor === "object") {
    return Object.values(valor as Record<string, unknown>).flatMap(
      normalizarMensagens,
    );
  }

  return [];
}

// Extrai erros por campo de respostas de validação (400/422),
// aceitando o formato ValidationProblemDetails do ASP.NET e variações.
export function extrairErrosDeCampo(error: unknown): ErrosDeCampo {
  if (!axios.isAxiosError(error)) return {};

  const data = error.response?.data;
  if (!data || typeof data !== "object") return {};

  const registro = data as Record<string, unknown>;
  const resultado: ErrosDeCampo = {};

  for (const chaveBloco of CHAVES_BLOCOS_ERRO) {
    const bloco = registro[chaveBloco];
    if (!bloco || typeof bloco !== "object" || Array.isArray(bloco)) continue;

    for (const [campo, valor] of Object.entries(
      bloco as Record<string, unknown>,
    )) {
      const mensagens = normalizarMensagens(valor);
      if (mensagens.length > 0 && !resultado[campo]) {
        resultado[campo] = mensagens[0];
      }
    }
  }

  return resultado;
}

export interface DetalhesErroRequisicao {
  status?: number;
  campos?: ErrosDeCampo;
}

// Mantém o status HTTP e os erros por campo junto da mensagem amigável.
export class RequisicaoError extends Error {
  readonly status?: number;
  readonly campos: ErrosDeCampo;

  constructor(message: string, detalhes: DetalhesErroRequisicao = {}) {
    super(message);
    this.name = "RequisicaoError";
    this.status = detalhes.status;
    this.campos = detalhes.campos ?? {};
  }
}

export function criarErroRequisicao(
  error: unknown,
  fallbackMessage: string,
): RequisicaoError {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;

  return new RequisicaoError(DomainException(error, fallbackMessage), {
    status,
    campos: extrairErrosDeCampo(error),
  });
}

export const Erro = (
  fallback: string,
  error?: unknown,
  setErro?: (mensagem: string) => void,
): string => {
  const mensagem =
    error !== undefined ? DomainException(error, fallback) : fallback;

  toastErro(mensagem);
  setErro?.(mensagem);

  return mensagem;
};
