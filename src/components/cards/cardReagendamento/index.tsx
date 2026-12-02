import Icon from "@/utils/icon";
import { Agendamento } from "@/api/agendamento";
import { useDadosAgendamento } from "@/hooks/useDadosAgendamentos";

interface CardReagendamentoProps {
  agendamento: Agendamento;
  nomeEquipe?: string;
  ativo?: boolean;
  onClick?: () => void;
}

export default function CardReagendamento({
  agendamento,
  nomeEquipe,
  ativo,
  onClick,
}: CardReagendamentoProps) {
  const { classeStatus, equipeExibida, enderecoCompleto } =
    useDadosAgendamento(agendamento, nomeEquipe);

  return (
    <article
      onClick={onClick}
      className={`card gap-4 ${classeStatus} ${
        onClick ? "cursor-pointer hover:opacity-90 transition-all" : ""
      } ${ativo ? "ring-2 ring-[var(--primary)] shadow-md" : ""}`}
    >
      <div className="flex_c">
        <h3 className="upper">
          {agendamento.nomeServico || "Serviço sem nome"}
        </h3>
        <h5>{equipeExibida}</h5>
      </div>
      <div className="center gap-1 smooth_info">
        <Icon name="local" size={24} />
        <p>{enderecoCompleto}</p>
      </div>
    </article>
  );
}
