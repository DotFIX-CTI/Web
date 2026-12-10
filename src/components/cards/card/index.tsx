import Link from "next/link";
import Icon from "@/utils/icon";
import { Agendamento } from "@/api/agendamento";
import { useDadosAgendamento } from "@/hooks/useDadosAgendamentos";
import style from "./card.module.css";

interface CardAgendamentoProps {
  agendamento: Agendamento;
  nomeEquipe?: string;
}

export default function Card({
  agendamento,
  nomeEquipe,
}: CardAgendamentoProps) {
  const {
    classeStatus,
    nomeStatus,
    enderecoCompleto,
    equipeExibida,
    dataFormatada,
    horaFormatada,
  } = useDadosAgendamento(agendamento, nomeEquipe);

  return (
    <Link href={`/detalheAgendamento/${agendamento.agendamentoID}`}>
      <article
        className={`card_small flex_c gap-2 between ${classeStatus} ${style.informacoes}`}
        style={{ width: "min(320px, 100%)" }}
      >
        <div className="flex between gap-2">
          <h2 className="upper">{agendamento.nomeServico}</h2>
          {nomeStatus && <span className="bold">{nomeStatus}</span>}
        </div>

        <div className="flex_c gap-2">
          <h5>{equipeExibida}</h5>

          {dataFormatada && (
            <p>
              {dataFormatada} às {horaFormatada}
            </p>
          )}

          <div className={`center gap-1 ${style.local}`}>
            <Icon name="local" size={16} />
            <p>{enderecoCompleto}</p>
          </div>
        </div>
      </article>
    </Link>
  );
}
