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

function montarEndereco(agendamento: Agendamento): string {
  const numero = agendamento.numero?.trim();
  const complemento = agendamento.complemento?.trim();

  return `${agendamento.logradouro?.trim() ?? ""}${
    numero ? `, ${numero}` : ""
  }${complemento ? ` - ${complemento}` : ""} - ${
    agendamento.bairro?.trim() ?? ""
  }`;
}

/**
 * Local atual da equipe: endereço do atendimento mais recente que já começou hoje.
 * Sem atendimento iniciado, mantém o valor calculado pela API (último
 * atendimento concluído hoje ou a sede).
 */
export function obterLocalAtualEquipe(
  equipe: Equipe,
  agendamentos: Agendamento[],
): string {
  const enderecoPadrao =
    equipe.enderecoAtual?.trim() || "Endereço não informado";
  const agora = new Date();
  const agoraMs = agora.getTime();

  const iniciados = agendamentos
    .map((agendamento) => ({
      agendamento,
      inicio: formatarDataLocal(agendamento.dataAgendamento),
    }))
    .filter(
      ({ agendamento, inicio }) =>
        normalizarStatus(agendamento) !== "cancelado" &&
        !Number.isNaN(inicio.getTime()) &&
        ehMesmoDia(inicio, agora) &&
        inicio.getTime() <= agoraMs,
    )
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime());

  const referencia = iniciados[iniciados.length - 1];
  if (!referencia) return enderecoPadrao;

  const endereco = montarEndereco(referencia.agendamento).trim();
  return endereco || enderecoPadrao;
}
