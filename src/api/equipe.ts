import { api } from "./api";
import { criarErroRequisicao } from "./domainException";
import { Funcionario } from "./funcionario";

export { obterUrlImagemEquipe } from "./imagem";

export interface StatusEquipe {
  statusEquipeID: number;
  nomeStatus: string;
}

export interface Equipe {
  equipeID: number;
  nomeEquipe: string;
  imgUrl?: string | null;
  enderecoAtual?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  statusEquipe?: StatusEquipe | null;
  funcionarios: Funcionario[];
}

export interface CriarEquipeDTO {
  nomeEquipe: string;
  statusEquipeID: number;
  funcionariosIds: number[];
  img?: File | null;
}

export interface AtualizarEquipeDTO {
  nomeEquipe: string;
  statusEquipeID: number;
  funcionariosIds?: number[];
  img?: File | null;
  removerImagem?: boolean;
}

function anexarFuncionarios(formData: FormData, ids?: number[]): void {
  if (!ids) return;

  for (const id of ids) {
    formData.append("FuncionariosIds", String(id));
  }
}

function montarFormDataCadastro(dados: CriarEquipeDTO): FormData {
  const formData = new FormData();
  formData.append("NomeEquipe", dados.nomeEquipe);
  formData.append("StatusEquipeID", String(dados.statusEquipeID));
  anexarFuncionarios(formData, dados.funcionariosIds);

  if (dados.img) {
    formData.append("Img", dados.img);
  }

  return formData;
}

function montarFormDataAtualizacao(dados: AtualizarEquipeDTO): FormData {
  const formData = new FormData();
  formData.append("NomeEquipe", dados.nomeEquipe);
  formData.append("StatusEquipeID", String(dados.statusEquipeID));
  anexarFuncionarios(formData, dados.funcionariosIds);

  if (dados.removerImagem !== undefined) {
    formData.append("RemoverImagem", String(dados.removerImagem));
  }

  if (dados.img) {
    formData.append("Img", dados.img);
  }

  return formData;
}

export async function cadastrarEquipe(dados: CriarEquipeDTO): Promise<Equipe> {
  try {
    const response = await api.post<Equipe>(
      "Equipe",
      montarFormDataCadastro(dados),
      { headers: { "Content-Type": undefined } },
    );

    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao cadastrar Equipe");
  }
}

export async function listarEquipe(): Promise<Equipe[]> {
  try {
    const response = await api.get<Equipe[]>("Equipe");
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao listar Equipes");
  }
}

export async function listarEquipePorId(id: string | number): Promise<Equipe> {
  try {
    const response = await api.get<Equipe>(`Equipe/${id}`);
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao buscar Equipe");
  }
}

export async function atualizarEquipe(
  id: number,
  dados: AtualizarEquipeDTO,
): Promise<Equipe> {
  try {
    const response = await api.put<Equipe>(
      `Equipe/${id}`,
      montarFormDataAtualizacao(dados),
      { headers: { "Content-Type": undefined } },
    );

    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao atualizar Equipe");
  }
}

export async function deletarEquipe(equipeId: string | number): Promise<void> {
  try {
    await api.delete(`Equipe/${equipeId}`);
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao excluir Equipe");
  }
}
