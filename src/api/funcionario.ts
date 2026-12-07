import { api } from "./api";
import { criarErroRequisicao } from "./domainException";
import { obterUrlImagemFuncionario } from "./imagem";

export interface Funcionario {
  funcionarioID: number;
  nome: string;
  email: string;
  senha?: string;
  imgUrl?: string | null;
  tipoFuncionario?: TipoFuncionarioSummary | null;
  tipoFuncionarioID?: number | null;
  equipe?: EquipeSummary | null;
  equipeID?: number | null;
}

export interface EquipeSummary {
  equipeID: number;
  nomeEquipe: string;
}

export interface TipoFuncionarioSummary {
  tipoFuncionarioID: number;
  nomeTipo: string;
}

export interface CadastrarFuncionarioDto {
  nome: string;
  email: string;
  senha: string;
  imgUrl?: string | null;
  tipoFuncionarioID?: number | null;
  equipeID?: number | null;
  fotoArquivo?: File | null;
}

export interface AtualizarFuncionarioDto {
  nome?: string;
  email?: string;
  imgUrl?: string | null;
  tipoFuncionarioID?: number | null;
  equipeID?: number | null;
  fotoArquivo?: File | null;
  removerImagem?: boolean;
}

export function obterUrlImagem(
  url?: string | null,
  funcionarioID?: number | null,
): string {
  return obterUrlImagemFuncionario(url, funcionarioID);
}

function montarFormDataCadastro(dados: CadastrarFuncionarioDto): FormData {
  const formData = new FormData();
  formData.append("Nome", dados.nome);
  formData.append("Email", dados.email);
  formData.append("Senha", dados.senha);

  if (dados.imgUrl) {
    formData.append("ImgUrl", dados.imgUrl);
  }

  if (dados.tipoFuncionarioID !== undefined && dados.tipoFuncionarioID !== null) {
    formData.append("TipoFuncionarioID", String(dados.tipoFuncionarioID));
  }

  if (dados.equipeID !== undefined && dados.equipeID !== null) {
    formData.append("EquipeID", String(dados.equipeID));
  }

  if (dados.fotoArquivo) {
    formData.append("Img", dados.fotoArquivo);
  }

  return formData;
}

function montarFormDataAtualizacao(dados: AtualizarFuncionarioDto): FormData {
  const formData = new FormData();

  if (dados.nome !== undefined) {
    formData.append("Nome", dados.nome);
  }

  if (dados.email !== undefined) {
    formData.append("Email", dados.email);
  }

  if (dados.imgUrl) {
    formData.append("ImgUrl", dados.imgUrl);
  }

  if (dados.tipoFuncionarioID !== undefined && dados.tipoFuncionarioID !== null) {
    formData.append("TipoFuncionarioID", String(dados.tipoFuncionarioID));
  }

  if (dados.equipeID !== undefined && dados.equipeID !== null) {
    formData.append("EquipeID", String(dados.equipeID));
  }

  if (dados.removerImagem !== undefined) {
    formData.append("RemoverImagem", String(dados.removerImagem));
  }

  if (dados.fotoArquivo) {
    formData.append("Img", dados.fotoArquivo);
  }

  return formData;
}

export async function cadastrarFuncionario(
  dados: CadastrarFuncionarioDto,
): Promise<Funcionario> {
  try {
    const response = await api.post<Funcionario>(
      "Funcionario",
      montarFormDataCadastro(dados),
      { headers: { "Content-Type": undefined } },
    );

    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao cadastrar Funcionario");
  }
}

export async function listarFuncionarios(): Promise<Funcionario[]> {
  try {
    const response = await api.get<Funcionario[]>("Funcionario");
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao listar Funcionarios");
  }
}

export async function listarFuncionarioPorId(
  id: string | number,
): Promise<Funcionario> {
  try {
    const response = await api.get<Funcionario>(`Funcionario/${id}`);
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao buscar Funcionario");
  }
}

export async function atualizarFuncionario(
  id: number,
  dados: AtualizarFuncionarioDto,
): Promise<Funcionario> {
  try {
    const response = await api.put<Funcionario>(
      `Funcionario/${id}`,
      montarFormDataAtualizacao(dados),
      { headers: { "Content-Type": undefined } },
    );

    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao atualizar Funcionario");
  }
}

export async function atualizarSenhaFuncionario(
  id: number,
  senha: string,
): Promise<void> {
  try {
    await api.patch(`Funcionario/senha/${id}`, { senha });
  } catch (error: unknown) {
    throw criarErroRequisicao(
      error,
      "Erro ao atualizar senha do funcionário",
    );
  }
}

export async function deletarFuncionario(
  funcionarioID: string | number,
): Promise<void> {
  try {
    await api.delete(`Funcionario/${funcionarioID}`);
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao excluir Funcionario");
  }
}
