import { api } from "./api";
import { criarErroRequisicao } from "./domainException";

export interface Agendamento {
  agendamentoID: number;
  nomeCliente: string;
  emailCliente?: string | null;
  telefoneCliente?: string | null;
  nomeServico: string;
  descricao?: string | null;
  cep?: string | null;
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
  complemento?: string | null;
  numero?: string | null;
  dataAgendamento: string;
  latitude: string;
  longitude: string;
  justificativaReagendamento?: string | null;
  equipe?: EquipeResumo | null;
  statusAgendamento?: StatusAgendamento | null;
}

export interface EquipeResumo {
  equipeID: number;
  nomeEquipe: string;
}

export interface StatusAgendamento {
  statusAgendamentoID: number;
  nomeStatus: string;
}

// DTO - GET consultar-cep
export interface DadosCepDto {
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
  latitude: number;
  longitude: number;
}

// DTO - POST sugerir
export interface SugestaoRequestDto {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
  numero?: string;
}

export interface CardSugestaoDto {
  equipeID: number;
  nomeEquipe: string;
  dataHoraSugerida: string;
  distanciaKm: number;
  motivoProximidade: string;
}

export interface SugestaoResponseDto {
  latitudeDestino: number;
  longitudeDestino: number;
  sugestoes: CardSugestaoDto[];
}

// DTO - POST autofill (extração de campos via IA)
export interface AutofillCurrentValues {
  nomeCliente?: string;
  emailCliente?: string;
  telefoneCliente?: string;
  nomeServico?: string;
  descricao?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  dataAgendamento?: string;
}

export interface AutofillRequestDto {
  message: string;
  currentValues?: AutofillCurrentValues;
}

export interface CamposAutofillDto {
  nomeCliente?: string | null;
  emailCliente?: string | null;
  telefoneCliente?: string | null;
  nomeServico?: string | null;
  descricao?: string | null;
  cep?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  dataAgendamento?: string | null;
}

export interface AutofillResponseDto {
  campos: CamposAutofillDto;
  missingFields: string[];
  isComplete: boolean;
}

// DTO - PATCH solicitar-reagendamento
export interface SolicitarReagendamentoDto {
  justificativa: string;
}

// DTO - PATCH confirmar-reagendamento
export interface ConfirmarReagendamentoDto {
  equipeID: number;
  novaDataAgendamento: string;
}

// DTO - POST
export interface CadastrarAgendamentoDto {
  nomeCliente: string;
  emailCliente: string;
  telefoneCliente: string;
  nomeServico: string;
  descricao?: string;
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
  complemento?: string;
  numero?: string;
  equipeID: number;
  dataAgendamento: string;
}

export type CriarAgendamentoPayload = CadastrarAgendamentoDto;

// DTO - PUT
export interface AtualizarAgendamentoDto extends CadastrarAgendamentoDto {
  statusAgendamentoID: number;
}

export type AtualizarAgendamentoPayload = AtualizarAgendamentoDto;

// POST
export async function cadastrarAgendamento(
  payload: CadastrarAgendamentoDto,
): Promise<Agendamento> {
  try {
    const response = await api.post<Agendamento>("Agendamento", payload);
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao cadastrar Agendamento");
  }
}

// GET (todos)
export async function listarAgendamento(): Promise<Agendamento[]> {
  try {
    const response = await api.get<Agendamento[]>("Agendamento");
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao listar Agendamentos");
  }
}

// GET (por equipe)
export async function listarAgendamentosPorEquipe(
  equipeId: number,
): Promise<Agendamento[]> {
  try {
    const response = await api.get<Agendamento[]>(
      `Agendamento/equipe/${equipeId}`,
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(
      error,
      "Erro ao listar Agendamentos da equipe",
    );
  }
}

// GET (por funcionário)
export async function listarAgendamentosPorFuncionario(
  funcionarioId: number,
): Promise<Agendamento[]> {
  try {
    const response = await api.get<Agendamento[]>(
      `Agendamento/funcionario/${funcionarioId}`,
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(
      error,
      "Erro ao listar Agendamentos do funcionário",
    );
  }
}

// GET (reagendamentos pendentes)
export async function listarReagendamentosPendentes(): Promise<Agendamento[]> {
  try {
    const response = await api.get<Agendamento[]>(
      "Agendamento/reagendamentos-pendentes",
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(
      error,
      "Erro ao listar reagendamentos pendentes",
    );
  }
}

// GET (por ID)
export async function listarAgendamentoPorId(id: number): Promise<Agendamento> {
  try {
    const response = await api.get<Agendamento>(`Agendamento/${id}`);
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao buscar Agendamento");
  }
}

// GET (dados de endereço e coordenadas por CEP)
export async function consultarCep(
  cep: string,
  numero?: string,
): Promise<DadosCepDto> {
  try {
    const response = await api.get<DadosCepDto>(
      `Agendamento/consultar-cep/${encodeURIComponent(cep)}`,
      { params: numero ? { numero } : undefined },
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao consultar CEP");
  }
}

// POST (sugestões de equipe e horário)
export async function sugerir(
  payload: SugestaoRequestDto,
): Promise<SugestaoResponseDto> {
  try {
    const response = await api.post<SugestaoResponseDto>(
      "Agendamento/sugerir",
      payload,
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao gerar sugestões");
  }
}

// POST (preenchimento automático do formulário a partir de texto livre)
export async function autofillAgendamento(
  payload: AutofillRequestDto,
): Promise<AutofillResponseDto> {
  try {
    const response = await api.post<AutofillResponseDto>(
      "Agendamento/autofill",
      payload,
      // A IA pode demorar (Gemini lento + até 3 tentativas de 30s no backend)
      { timeout: 100000 },
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao preencher o formulário com IA");
  }
}

// PATCH (solicitar reagendamento)
export async function solicitarReagendamento(
  id: number,
  payload: SolicitarReagendamentoDto,
): Promise<Agendamento> {
  try {
    const response = await api.patch<Agendamento>(
      `Agendamento/${id}/solicitar-reagendamento`,
      payload,
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao solicitar reagendamento");
  }
}

// PATCH (confirmar reagendamento)
export async function confirmarReagendamento(
  id: number,
  payload: ConfirmarReagendamentoDto,
): Promise<Agendamento> {
  try {
    const response = await api.patch<Agendamento>(
      `Agendamento/${id}/confirmar-reagendamento`,
      payload,
    );
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao confirmar reagendamento");
  }
}

// PUT
export async function atualizarAgendamento(
  id: number,
  payload: AtualizarAgendamentoDto,
): Promise<Agendamento> {
  try {
    const response = await api.put<Agendamento>(`Agendamento/${id}`, payload);
    return response.data;
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao atualizar Agendamento");
  }
}

// DELETE
export async function deletarAgendamento(
  agendamentoId: string | number,
): Promise<void> {
  try {
    await api.delete(`Agendamento/${agendamentoId}`);
  } catch (error: unknown) {
    throw criarErroRequisicao(error, "Erro ao excluir Agendamento");
  }
}
