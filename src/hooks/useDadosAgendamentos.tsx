import { useMemo } from "react";
import { Agendamento } from "@/api/agendamento";
import {
  STATUS,
  ClasseStatus,
  resolverClasseStatusAgendamento,
} from "@/utils/statusEquipe";

export { STATUS };
export const resolverStatusAgendamento = resolverClasseStatusAgendamento;
export type StatusClasse = ClasseStatus;

export function useDadosAgendamento(
  agendamento: Agendamento,
  nomeEquipe?: string,
) {
  return useMemo(() => {
    const nomeStatus = agendamento.statusAgendamento?.nomeStatus ?? "";
    const classeStatus = resolverStatusAgendamento(agendamento);

    const enderecoCompleto = `${agendamento.logradouro}, ${agendamento.numero} - ${agendamento.bairro}, ${agendamento.cidade}/${agendamento.estado}`;

    const equipesLista = Array.isArray(agendamento.equipe)
      ? agendamento.equipe
      : agendamento.equipe
        ? [agendamento.equipe]
        : [];

    const nomesEquipes = equipesLista
      .map((e) => e?.nomeEquipe)
      .filter((nome): nome is string => Boolean(nome?.trim()));

    const equipeExibida =
      nomeEquipe?.trim() ||
      (nomesEquipes.length > 0 ? nomesEquipes.join(", ") : "Sem equipe");

    return {
      classeStatus,
      nomeStatus,
      enderecoCompleto,
      equipeExibida,
      dataAgendamento: agendamento.dataAgendamento,
    };
  }, [agendamento, nomeEquipe]);
}
