import axios from "axios";
import secureLocalStorage from "react-secure-storage";

const API_URL_PADRAO = "https://dotfix1.onrender.com/api";

export const CHAVE_TOKEN = "Token";
export const CHAVE_FUNCIONARIO = "Funcionario";
export const EVENTO_SESSAO_EXPIRADA = "sessao-expirada";

function resolverBaseUrl(): string {
  const configurada = (process.env.NEXT_PUBLIC_API_URL ?? "").trim();
  return (configurada || API_URL_PADRAO).replace(/\/+$/, "");
}

export const api = axios.create({
  baseURL: resolverBaseUrl(),
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

function obterToken(): string | null {
  try {
    const token = secureLocalStorage.getItem(CHAVE_TOKEN);
    return typeof token === "string" && token ? token : null;
  } catch {
    return null;
  }
}

api.interceptors.request.use(
  (config) => {
    const token = obterToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: unknown) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const status = axios.isAxiosError(error)
      ? error.response?.status
      : undefined;

    if (status === 401 && typeof window !== "undefined") {
      try {
        secureLocalStorage.removeItem(CHAVE_TOKEN);
        secureLocalStorage.removeItem(CHAVE_FUNCIONARIO);
      } catch {
        return Promise.reject(error);
      }

      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }

    return Promise.reject(error);
  },
);
