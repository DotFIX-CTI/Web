import secureLocalStorage from "react-secure-storage";
import { api, CHAVE_FUNCIONARIO, CHAVE_TOKEN } from "@/api/api";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Erro } from "@/api/domainException";
import { Funcionario } from "@/api/funcionario";
import { toastSucesso } from "@/utils/toast";
import { extrairFuncionarioDoToken } from "@/api/auth";

interface LoginResponse {
  token: string;
  usuario?: Funcionario;
}

function obterSessaoInicial(): Funcionario | null {
  if (typeof window === "undefined") return null;

  const tokenSalvo = secureLocalStorage.getItem(CHAVE_TOKEN);
  const userSalvo = secureLocalStorage.getItem(CHAVE_FUNCIONARIO);

  if (tokenSalvo && userSalvo) {
    return userSalvo as Funcionario;
  }

  return null;
}

export function useAuth() {
  const [funcionario, setFuncionario] = useState<Funcionario | null>(
    obterSessaoInicial,
  );
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const router = useRouter();

  function finalizarLogin(data: LoginResponse) {
    const token = data.token;
    const funcionarioLogado =
      data.usuario ?? (token ? extrairFuncionarioDoToken(token) : null);

    if (!token || !funcionarioLogado) {
      throw new Error("Resposta de autenticação inválida do servidor.");
    }

    secureLocalStorage.setItem(CHAVE_TOKEN, token);
    secureLocalStorage.setItem(CHAVE_FUNCIONARIO, funcionarioLogado);
    setFuncionario(funcionarioLogado);

    router.push("/dashboard");
  }

  async function login(email: string, senha: string) {
    setLoading(true);
    setErro(null);

    try {
      const { data } = await api.post<LoginResponse>("/Autenticacao/login", {
        email,
        senha,
      });

      finalizarLogin(data);
      toastSucesso("Login realizado com sucesso!");
    } catch (error: unknown) {
      const mensagem =
        error instanceof Error ? error.message : "Erro ao realizar login.";
      Erro(mensagem, error, setErro);
    } finally {
      setLoading(false);
    }
  }

  async function loginComGoogle(idToken: string) {
    setLoading(true);
    setErro(null);

    try {
      const { data } = await api.post<LoginResponse>("/Autenticacao/google", {
        idToken,
      });

      finalizarLogin(data);
      toastSucesso("Login com Google realizado com sucesso!");
    } catch (error: unknown) {
      Erro("Não foi possível entrar com o Google.", error, setErro);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    secureLocalStorage.removeItem(CHAVE_TOKEN);
    secureLocalStorage.removeItem(CHAVE_FUNCIONARIO);
    setFuncionario(null);
    router.push("/");
  }

  return { funcionario, login, loginComGoogle, logout, loading, erro };
}
