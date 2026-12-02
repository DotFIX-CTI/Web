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
  const {
    classeStatus,
    equipeExibida,
    enderecoCompleto,
    dataFormatada,
    horaFormatada,
  } = useDadosAgendamento(agendamento, nomeEquipe);

  return (
    <article
      onClick={onClick}
      className={`card gap-4 ${classeStatus} ${
        onClick ? "cursor-pointer hover:opacity-90 transition-all" : ""
      } ${ativo ? "ring-2 ring-[var(--primary)] shadow-md" : ""}`}
    >
      <div className="flex between gap-2">
        <div className="flex_c gap-1">
          <h3 className="upper">
            {agendamento.nomeServico || "Serviço sem nome"}
          </h3>
          <p>
            <strong>{agendamento.nomeCliente}</strong>
          </p>
        </div>
        <div className="flex_c gap-1 self-start">
          <h5>{dataFormatada || "Data não informada"}</h5>
          <p>{horaFormatada}</p>
        </div>
      </div>

      <div className="flex_c gap-1">
        <div className="center gap-1">
          <Icon name="team" size={20} />
          <p>{equipeExibida}</p>
        </div>
        <div className="center gap-1 items-start">
          <Icon name="local" size={20} />
          <p>{enderecoCompleto}</p>
        </div>
        {agendamento.justificativaReagendamento && (
          <div className="center gap-1 items-start">
            <Icon name="info" size={20} />
            <p>{agendamento.justificativaReagendamento}</p>
          </div>
        )}
      </div>

      {onClick && (
        <div className="center between gap-1">
          <p>{ativo ? "Selecionado para validação" : "Clique para validar"}</p>
          <Icon name="right" size={20} />
        </div>
      )}
    </article>
  );
}
