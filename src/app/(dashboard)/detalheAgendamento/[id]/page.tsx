"use client";

import Main from "@/utils/main";
import Button from "@/components/button";
import CardMapa from "@/components/cards/cardMapa";
import CardEquipe from "@/components/cards/cardEquipe";
import { useParams } from "next/navigation";
import { useEquipe } from "@/hooks/useEquipe";
import { useAgendamento } from "@/hooks/useAgendamento";
import { formatarDataEHora } from "@/utils/formatarData";
import { obterDadosAgendamento } from "@/utils/agendamento";
import { EstadoCarregando, EstadoErro } from "@/components/estado";

export default function DetalheAgendamento() {
  const params = useParams<{ id: string }>();

  const {
    agendamento,
    carregando: carregandoAg,
    erro,
    recarregar,
  } = useAgendamento(Number(params.id));

  const dadosAgendamento = agendamento
    ? obterDadosAgendamento(agendamento)
    : null;

  const {
    equipe,
    carregando: carregandoEq,
    erro: erroEquipe,
    recarregar: recarregarEquipe,
  } = useEquipe(dadosAgendamento?.equipeId ?? 0);

  if (carregandoAg) {
    return (
      <Main responsive>
        <EstadoCarregando pagina mensagem="Carregando detalhes do agendamento..." />
      </Main>
    );
  }

  if (erro || !agendamento || !dadosAgendamento) {
    return (
      <Main responsive>
        <section className="center_c gap-4">
          <EstadoErro
            mensagem={erro ?? "Agendamento não encontrado."}
            aoTentarNovamente={recarregar}
          />
          <Button icon="left" link="/dashboard" variant="secondary">
            Voltar
          </Button>
        </section>
      </Main>
    );
  }

  const dataFormatada = dadosAgendamento.dataAgendamento
    ? formatarDataEHora(dadosAgendamento.dataAgendamento)
    : "";

  return (
    <Main responsive>
      <section className="grid3 gap-12 max_width items-start">
        <div className="flex_c gap-8 min-w-0">
          <article
            className={`card between gap-4 ${dadosAgendamento.classeStatus}`}
          >
            <div className="flex_c gap-4">
              <div className="flex_c">
                <h1 className="upper">{agendamento.nomeServico}</h1>
                {dataFormatada && <h4>{dataFormatada}</h4>}
              </div>
              <p>
                {agendamento.descricao ||
                  "Nenhuma descrição informada para este serviço."}
              </p>
            </div>

            <div className="flex flex-wrap between gap-3">
              <Button
                icon="reschudule"
                link={`/agendamento?id=${agendamento.agendamentoID}&modo=reagendar`}
                variant="attention"
              >
                Reagendar
              </Button>
              <Button
                icon="edit"
                link={`/agendamento?id=${agendamento.agendamentoID}`}
                variant="secondary"
              >
                Editar
              </Button>
            </div>
          </article>
          {carregandoEq ? (
            <EstadoCarregando mensagem="Carregando equipe..." />
          ) : erroEquipe ? (
            <EstadoErro
              mensagem={erroEquipe}
              aoTentarNovamente={recarregarEquipe}
            />
          ) : equipe ? (
            <CardEquipe equipe={equipe} />
          ) : (
            <p>Equipe não encontrada.</p>
          )}
        </div>
        <div className="flex min-w-0 h-[720px] max-[1200px]:h-[500px]">
          <CardMapa agendamento={agendamento} />
        </div>
      </section>
    </Main>
  );
}
