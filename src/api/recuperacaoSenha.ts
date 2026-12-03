import { api } from "./api";
import { criarErroRequisicao } from "./domainException";

export async function solicitarCodigoRecuperacao(email: string): Promise<void> {
  try {
    await api.post("Autenticacao/esqueci-senha", { email });
  } catch (error: unknown) {
    throw criarErroRequisicao(
      error,
      "Erro ao solicitar o código de recuperação de senha",
    );
  }
}

export async function redefinirSenha(
  email: string,
  codigo: string,
  novaSenha: string,
): Promise<void> {
  try {
    await api.post("Autenticacao/redefinir-senha", {
      email,
      codigo,
      novaSenha,
    });
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao redefinir a senha");
  }
}
