"use client";

import secureLocalStorage from "react-secure-storage";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  api,
  CHAVE_FUNCIONARIO,
  CHAVE_TOKEN,
  EVENTO_SESSAO_EXPIRADA,
} from "@/api/api";
import { extrairFuncionarioDoToken, tokenExpirado } from "@/api/auth";
import { Erro } from "@/api/domainException";
import { Funcionario } from "@/api/funcionario";
import { toastErro, toastSucesso } from "@/utils/toast";

interface LoginResponse {
  token: string;
  usuario?: Funcionario;
}

interface Sessao {
  token: string;
  funcionario: Funcionario;
}

interface AuthContexto {
  funcionario: Funcionario | null;
  autenticado: boolean;
  pronto: boolean;
  loading: boolean;
  erro: string | null;
  login: (email: string, senha: string) => Promise<void>;
  loginComGoogle: (idToken: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContexto | null>(null);

const emptySubscribe = () => () => {};

function useHidratado() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function lerSessao(): Sessao | null {
  if (typeof window === "undefined") return null;

  try {
    const token = secureLocalStorage.getItem(CHAVE_TOKEN);
    const funcionario = secureLocalStorage.getItem(CHAVE_FUNCIONARIO);

    if (typeof token !== "string" || !token || !funcionario) {
      return null;
    }

    if (tokenExpirado(token)) {
      return null;
    }

    return { token, funcionario: funcionario as Funcionario };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(lerSessao);
  const hidratado = useHidratado();
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const router = useRouter();

  const aplicarSessao = useCallback(
    (data: LoginResponse, mensagemSucesso: string) => {
      const token = data.token;
      const funcionarioLogado =
        data.usuario ?? (token ? extrairFuncionarioDoToken(token) : null);

      if (!token || !funcionarioLogado) {
        throw new Error("Resposta de autenticação inválida do servidor.");
      }

      secureLocalStorage.setItem(CHAVE_TOKEN, token);
      secureLocalStorage.setItem(CHAVE_FUNCIONARIO, funcionarioLogado);

      setSessao({ token, funcionario: funcionarioLogado });
      toastSucesso(mensagemSucesso);
      router.push("/dashboard");
    },
    [router],
  );

  const login = useCallback(
    async (email: string, senha: string) => {
      setLoading(true);
      setErro(null);

      try {
        const { data } = await api.post<LoginResponse>("/Autenticacao/login", {
          email,
          senha,
        });

        aplicarSessao(data, "Login realizado com sucesso!");
      } catch (error: unknown) {
        const mensagem =
          error instanceof Error ? error.message : "Erro ao realizar login.";
        Erro(mensagem, error, setErro);
      } finally {
        setLoading(false);
      }
    },
    [aplicarSessao],
  );

  const loginComGoogle = useCallback(
    async (idToken: string) => {
      setLoading(true);
      setErro(null);

      try {
        const { data } = await api.post<LoginResponse>("/Autenticacao/google", {
          idToken,
        });

        aplicarSessao(data, "Login com Google realizado com sucesso!");
      } catch (error: unknown) {
        Erro("Não foi possível entrar com o Google.", error, setErro);
      } finally {
        setLoading(false);
      }
    },
    [aplicarSessao],
  );

  const logout = useCallback(() => {
    secureLocalStorage.removeItem(CHAVE_TOKEN);
    secureLocalStorage.removeItem(CHAVE_FUNCIONARIO);
    setSessao(null);
    router.push("/");
  }, [router]);

  useEffect(() => {
    const aoExpirar = () => {
      setSessao(null);
      toastErro("Sessão expirada. Entre novamente.");
      router.replace("/");
    };

    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    return () =>
      window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
  }, [router]);

  const valor = useMemo<AuthContexto>(
    () => ({
      funcionario: sessao?.funcionario ?? null,
      autenticado: Boolean(sessao),
      pronto: hidratado,
      loading,
      erro,
      login,
      loginComGoogle,
      logout,
    }),
    [sessao, hidratado, loading, erro, login, loginComGoogle, logout],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContexto {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("useAuth precisa ser usado dentro de AuthProvider.");
  }

  return contexto;
}
