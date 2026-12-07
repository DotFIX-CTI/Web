"use client";

import {
  HubConnectionBuilder,
  LogLevel,
  type HubConnection,
} from "@microsoft/signalr";
import secureLocalStorage from "react-secure-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CHAVE_TOKEN } from "@/api/api";
import { toastInfo } from "@/utils/toast";

export const EVENTO_REAGENDAMENTO = "reagendamento-solicitado";

interface NotificacoesContexto {
  pendentes: number;
  limparPendentes: () => void;
}

const NotificacoesContext = createContext<NotificacoesContexto | null>(null);

const API_URL_PADRAO = "https://localhost:7284/api";

function resolverUrlHub(): string {
  const base = ((process.env.NEXT_PUBLIC_API_URL ?? "").trim() || API_URL_PADRAO)
    .replace(/\/+$/, "")
    .replace(/\/api$/i, "");

  return `${base}/hubs/notificacoes`;
}

function obterToken(): string {
  try {
    const token = secureLocalStorage.getItem(CHAVE_TOKEN);
    return typeof token === "string" ? token : "";
  } catch {
    return "";
  }
}

export function NotificacoesProvider({ children }: { children: ReactNode }) {
  const [pendentes, setPendentes] = useState(0);
  const conexaoRef = useRef<HubConnection | null>(null);

  useEffect(() => {
    const urlHub = resolverUrlHub();
    let cancelado = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const conexao = new HubConnectionBuilder()
      // Autenticação via header Bearer (sem cookies): credenciais quebrariam
      // o preflight contra a política CORS da API (AllowAnyOrigin).
      .withUrl(urlHub, { accessTokenFactory: obterToken, withCredentials: false })
      .withAutomaticReconnect()
      // O StrictMode monta o efeito duas vezes em dev; a primeira conexão é
      // interrompida no meio da negociação e não deve poluir o console.
      .configureLogging({
        log: (nivel, mensagem) => {
          if (mensagem.includes("stopped during negotiation")) return;
          if (nivel >= LogLevel.Warning) console.warn(mensagem);
        },
      })
      .build();

    conexao.on(
      EVENTO_REAGENDAMENTO,
      (agendamento: { agendamentoID?: number } | null) => {
        setPendentes((anterior) => anterior + 1);

        const id = agendamento?.agendamentoID;
        toastInfo(
          id
            ? `Nova solicitação de reagendamento (FIX-${id}).`
            : "Nova solicitação de reagendamento.",
        );

        window.dispatchEvent(
          new CustomEvent(EVENTO_REAGENDAMENTO, { detail: agendamento }),
        );
      },
    );

    async function conectar() {
      if (cancelado || !obterToken()) return;

      try {
        await conexao.start();
      } catch (erro) {
        console.warn(
          `Falha ao conectar ao hub ${urlHub}. Nova tentativa em 10s.`,
          erro,
        );
        if (!cancelado) timer = setTimeout(conectar, 10_000);
      }
    }

    void conectar();
    conexaoRef.current = conexao;

    return () => {
      cancelado = true;
      if (timer) clearTimeout(timer);
      conexaoRef.current = null;
      conexao.stop();
    };
  }, []);

  const limparPendentes = useCallback(() => setPendentes(0), []);

  return (
    <NotificacoesContext.Provider value={{ pendentes, limparPendentes }}>
      {children}
    </NotificacoesContext.Provider>
  );
}

export function useNotificacoes(): NotificacoesContexto {
  const contexto = useContext(NotificacoesContext);

  if (!contexto) {
    throw new Error(
      "useNotificacoes precisa ser usado dentro de NotificacoesProvider.",
    );
  }

  return contexto;
}
