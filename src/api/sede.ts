import { api } from "./api";
import { criarErroRequisicao } from "./domainException";

export interface SedeDaEmpresa {
  sedeDaEmpresaID: number;
  cep: string;
  numero: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
  latitude: number;
  longitude: number;
}

export async function obterSede(): Promise<SedeDaEmpresa | null> {
  try {
    const response = await api.get<SedeDaEmpresa[]>("SedeDaEmpresa");
    return response.data[0] ?? null;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao buscar a sede");
  }
}
