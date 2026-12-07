import Link from "next/link";
import Button from "@/components/button";
import CardData from "@/components/cards/cardData";
import { Agendamento } from "@/api/agendamento";
import { montarLinkEmail, montarLinkWhatsapp } from "@/utils/contato";
import style from "./card.module.css";

interface CardProximoAgendamentoProps {
  agendamento: Agendamento;
  nomeEquipe?: string;
}

export default function CardProximoAgendamento({
  agendamento,
  nomeEquipe,
}: CardProximoAgendamentoProps) {
  const linkEmail = montarLinkEmail(agendamento.emailCliente);
  const linkWhatsapp = montarLinkWhatsapp(
    agendamento.telefoneCliente,
    agendamento.nomeCliente,
  );

  return (
    <article className={`center between gap-2 ${style.info}`}>
      <Link
        href={`/detalheAgendamento/${agendamento.agendamentoID}`}
        className={`grid3 gap-4 items-center`}
      >
        <CardData agendamento={agendamento} nomeEquipe={nomeEquipe} />

        <div className="flex_c">
          <h4>{agendamento.nomeCliente}</h4>
          <p>{agendamento.emailCliente || agendamento.nomeServico}</p>
        </div>
      </Link>

      {(linkEmail || linkWhatsapp) && (
        <div className={`flex_c ${style.contatos} gap-2`}>
          {linkEmail && (
            <Button
              icon="mail"
              noText
              link={linkEmail}
              aria-label={`Enviar e-mail para ${agendamento.nomeCliente}`}
            />
          )}
          {linkWhatsapp && (
            <Button
              icon="whatsapp"
              noText
              target="_blank"
              link={linkWhatsapp}
              aria-label={`Conversar com ${agendamento.nomeCliente} no WhatsApp`}
            />
          )}
        </div>
      )}
    </article>
  );
}
