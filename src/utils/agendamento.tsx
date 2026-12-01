import { Agendamento } from "@/api/agendamento";
import {
  formatarData,
  formatarHora,
} from "@/utils/formatarData";
import {
  ClasseStatus,
  resolverClasseStatusAgendamento,
} from "@/utils/status";

export interface DadosFormatadosAgendamento {
  classeStatus: ClasseStatus;
  nomeStatus: string;
  enderecoCompleto: string;
  equipeId: number;
  equipeExibida: string;
  dataAgendamento: string;
  dataFormatada: string;
  horaFormatada: string;
}

function montarEndereco(agendamento: Agendamento): string {
  const linha = [
    [agendamento.logradouro, agendamento.numero].filter(Boolean).join(", "),
    agendamento.bairro,
    [agendamento.cidade, agendamento.estado].filter(Boolean).join(" - "),
    agendamento.cep,
  ]
    .filter(Boolean)
    .join(", ");

  return linha || "Endereço não informado";
}

export function obterDadosAgendamento(
  agendamento: Agendamento,
  nomeEquipe?: string,
): DadosFormatadosAgendamento {
  const equipeId = agendamento.equipe?.equipeID ?? 0;
  const dataAgendamento = agendamento.dataAgendamento || "";

  return {
    classeStatus: resolverClasseStatusAgendamento(agendamento),
    nomeStatus: agendamento.statusAgendamento?.nomeStatus ?? "",
    enderecoCompleto: montarEndereco(agendamento),
    equipeId,
    equipeExibida:
      nomeEquipe?.trim() ||
      agendamento.equipe?.nomeEquipe?.trim() ||
      (equipeId ? `Equipe #${equipeId}` : "Sem equipe"),
    dataAgendamento,
    dataFormatada: formatarData(dataAgendamento),
    horaFormatada: formatarHora(dataAgendamento),
  };
}
