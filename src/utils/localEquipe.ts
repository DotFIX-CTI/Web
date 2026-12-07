import { Agendamento } from "@/api/agendamento";
import { Equipe } from "@/api/equipe";
import { ehMesmoDia, formatarDataLocal } from "@/utils/formatarData";

function normalizarStatus(agendamento: Agendamento): string {
  return (agendamento.statusAgendamento?.nomeStatus ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function montarEnderecoAgendamento(agendamento: Agendamento): string {
  const logradouro = agendamento.logradouro?.trim() ?? "";
  const numero = agendamento.numero?.trim();
  const complemento = agendamento.complemento?.trim();
  const bairro = agendamento.bairro?.trim() ?? "";

  const rua = `${logradouro}${numero ? `, ${numero}` : ""}${
    complemento ? ` - ${complemento}` : ""
  }`;

  return [rua, bairro].filter(Boolean).join(" - ");
}

function inicioEmMs(agendamento: Agendamento): number | null {
  if (normalizarStatus(agendamento) === "cancelado") return null;

  const inicio = formatarDataLocal(agendamento.dataAgendamento);
  return Number.isNaN(inicio.getTime()) ? null : inicio.getTime();
}

/**
 * Atendimento mais recente que já começou hoje: onde a equipe está agora.
 */
export function obterAgendamentoEmAtendimento(
  agendamentos: Agendamento[],
  agora: Date = new Date(),
): Agendamento | null {
  const agoraMs = agora.getTime();
  let referencia: { agendamento: Agendamento; inicio: number } | null = null;

  for (const agendamento of agendamentos) {
    const inicioMs = inicioEmMs(agendamento);
    if (inicioMs === null || inicioMs > agoraMs) continue;
    if (!ehMesmoDia(new Date(inicioMs), agora)) continue;

    if (!referencia || inicioMs > referencia.inicio) {
      referencia = { agendamento, inicio: inicioMs };
    }
  }

  return referencia?.agendamento ?? null;
}

/**
 * Próximo atendimento que a equipe ainda vai realizar (o mais próximo).
 */
export function obterProximoAgendamento(
  agendamentos: Agendamento[],
  agora: Date = new Date(),
): Agendamento | null {
  const agoraMs = agora.getTime();
  let referencia: { agendamento: Agendamento; inicio: number } | null = null;

  for (const agendamento of agendamentos) {
    const inicioMs = inicioEmMs(agendamento);
    if (inicioMs === null || inicioMs <= agoraMs) continue;

    if (!referencia || inicioMs < referencia.inicio) {
      referencia = { agendamento, inicio: inicioMs };
    }
  }

  return referencia?.agendamento ?? null;
}

/**
 * Local atual da equipe: endereço do atendimento em andamento hoje; sem
 * atendimento iniciado, o próximo atendimento que a equipe vai atender;
 * por fim, o valor calculado pela API (último concluído ou a sede).
 */
export function obterLocalAtualEquipe(
  equipe: Equipe,
  agendamentos: Agendamento[],
): string {
  const agora = new Date();
  const referencia =
    obterAgendamentoEmAtendimento(agendamentos, agora) ??
    obterProximoAgendamento(agendamentos, agora);

  if (referencia) {
    const endereco = montarEnderecoAgendamento(referencia);
    if (endereco) return endereco;
  }

  return equipe.enderecoAtual?.trim() || "Endereço não informado";
}
