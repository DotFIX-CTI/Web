export const STATUS = {
  concluido: "concluido",
  confirmado: "confirmado",
  pendente: "pendente",
  atrasado: "atrasado",
  cancelado: "cancelado",
} as const;

export type ClasseStatus = (typeof STATUS)[keyof typeof STATUS];
export type ClasseStatusEquipe = ClasseStatus;

// ==========================================
// 1. STATUS DA EQUIPE
// 1: Livre / Disponível / Ativo -> concluido
// 2: Ocupado / Pendente -> pendente
// ==========================================
export const MAPA_STATUS_EQUIPE_POR_ID: Record<number, ClasseStatus> = {
  1: STATUS.concluido, // Livre
  2: STATUS.pendente, // Ocupado
  3: STATUS.atrasado,
  4: STATUS.cancelado,
};

export const MAPA_STATUS_EQUIPE_POR_NOME: Record<string, ClasseStatus> = {
  livre: STATUS.concluido,
  ocupado: STATUS.pendente,
  ocupada: STATUS.pendente,
  ativo: STATUS.concluido,
  ativa: STATUS.concluido,
  disponivel: STATUS.concluido,
  disponível: STATUS.concluido,
  pendente: STATUS.pendente,
  atrasado: STATUS.atrasado,
  inativo: STATUS.cancelado,
  inativa: STATUS.cancelado,
  cancelado: STATUS.cancelado,
};

export interface DadosStatusEquipe {
  statusEquipe?: {
    statusEquipeID?: number;
    nomeStatus?: string;
  } | null;
}

export function resolverClasseStatusEquipe(
  equipe: DadosStatusEquipe,
): ClasseStatus {
  const statusId = equipe.statusEquipe?.statusEquipeID;
  const nomeNormalizado = (equipe.statusEquipe?.nomeStatus ?? "")
    .trim()
    .toLowerCase();

  return (
    (statusId !== undefined
      ? MAPA_STATUS_EQUIPE_POR_ID[statusId]
      : undefined) ??
    MAPA_STATUS_EQUIPE_POR_NOME[nomeNormalizado] ??
    STATUS.concluido
  );
}

// ==========================================
// 2. STATUS DO AGENDAMENTO
// 1: Concluído
// 2: Pendente
// 3: Atrasado
// 4: Cancelado
// 5: Aguardando Reagendamento
// ==========================================
export const MAPA_STATUS_AGENDAMENTO_POR_ID: Record<number, ClasseStatus> = {
  1: STATUS.concluido,
  2: STATUS.pendente,
  3: STATUS.atrasado,
  4: STATUS.cancelado,
  5: STATUS.pendente,
};

export const MAPA_STATUS_AGENDAMENTO_POR_NOME: Record<string, ClasseStatus> = {
  concluido: STATUS.concluido,
  concluído: STATUS.concluido,
  confirmado: STATUS.concluido,
  confirmada: STATUS.concluido,
  "em andamento": STATUS.concluido,
  pendente: STATUS.pendente,
  atrasado: STATUS.atrasado,
  cancelado: STATUS.cancelado,
  "aguardando reagendamento": STATUS.pendente,
};

export interface DadosStatusAgendamento {
  statusAgendamento?: {
    statusAgendamentoID?: number;
    nomeStatus?: string;
  } | null;
}

export function resolverClasseStatusAgendamento(
  agendamento: DadosStatusAgendamento,
): ClasseStatus {
  const statusId = agendamento.statusAgendamento?.statusAgendamentoID;
  const nomeNormalizado = (agendamento.statusAgendamento?.nomeStatus ?? "")
    .trim()
    .toLowerCase();

  return (
    (statusId !== undefined
      ? MAPA_STATUS_AGENDAMENTO_POR_ID[statusId]
      : undefined) ??
    MAPA_STATUS_AGENDAMENTO_POR_NOME[nomeNormalizado] ??
    STATUS.pendente
  );
}
