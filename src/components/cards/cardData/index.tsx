import { Agendamento } from "@/api/agendamento";
import { useDadosAgendamento } from "@/hooks/useDadosAgendamentos";

interface CardDataProps {
  agendamento: Agendamento;
  nomeEquipe?: string;
}

export default function CardData({ agendamento, nomeEquipe }: CardDataProps) {
  const { classeStatus, equipeExibida, dataFormatada, horaFormatada } =
    useDadosAgendamento(agendamento, nomeEquipe);

  return (
    <article className={`card gap-2 ${classeStatus}`} style={{ width: "100%" }}>
      <div className="flex_c">
        <h4>{dataFormatada}</h4>
        <p>{horaFormatada}</p>
      </div>
      <h5>{equipeExibida}</h5>
    </article>
  );
}
