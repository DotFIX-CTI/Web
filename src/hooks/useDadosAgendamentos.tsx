import { useMemo } from "react";
import { Agendamento } from "@/api/agendamento";
import { obterDadosAgendamento } from "@/utils/agendamento";

export function useDadosAgendamento(
  agendamento: Agendamento,
  nomeEquipe?: string,
) {
  return useMemo(
    () => obterDadosAgendamento(agendamento, nomeEquipe),
    [agendamento, nomeEquipe],
  );
}
