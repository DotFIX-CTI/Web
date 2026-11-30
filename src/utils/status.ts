import { OpcaoStatus } from "@/components/pesquisa";

export const STATUS = {
  confirmado: "confirmado",
  pendente: "pendente",
  atrasado: "atrasado",
  cancelado: "cancelado",
  concluido: "concluido",
} as const;

export type ClasseStatus = (typeof STATUS)[keyof typeof STATUS];

// ==========================================
// 1. STATUS DA EQUIPE
// 1: Livre -> concluido
// 2: Ocupado -> pendente
// ==========================================
export const MAPA_STATUS_EQUIPE_POR_ID: Record<number, ClasseStatus> = {
  1: STATUS.concluido,
  2: STATUS.pendente,
};

export const MAPA_STATUS_EQUIPE_POR_NOME: Record<string, ClasseStatus> = {
  livre: STATUS.concluido,
  ocupado: STATUS.pendente,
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

export const OPCOES_STATUS_AGENDAMENTO: OpcaoStatus[] = [
  { label: "Todos", value: "TODOS", className: "status_todos", icon: "filter" },
  {
    label: "Concluído",
    value: "CONCLUIDO",
    className: "concluido",
    icon: "free",
  },
  {
    label: "Pendente",
    value: "PENDENTE",
    className: "pendente",
    icon: "calendar",
  },
  {
    label: "Atrasado",
    value: "ATRASADO",
    className: "atrasado",
    icon: "reschudule",
  },
  {
    label: "Cancelado",
    value: "CANCELADO",
    className: "cancelado",
    icon: "busy",
  },
];

export const OPCOES_STATUS_EQUIPE: OpcaoStatus[] = [
  { label: "Todos", value: "TODOS", className: "status_todos", icon: "filter" },
  { label: "Livre", value: "1", className: "concluido", icon: "free" },
  { label: "Ocupado", value: "2", className: "pendente", icon: "calendar" },
];
