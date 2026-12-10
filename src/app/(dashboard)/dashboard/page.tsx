"use client";

import Main from "@/utils/main";
import Button from "@/components/button";
import Pesquisa from "@/components/pesquisa";
import Calendario from "@/components/calendario";
import CardProximoAgendamento from "@/components/cards/cardProximoAgendamento";
import { useState, useMemo } from "react";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { OPCOES_STATUS_AGENDAMENTO } from "@/utils/status";
import { obterDadosAgendamento } from "@/utils/agendamento";
import { EstadoCarregando, EstadoErro } from "@/components/estado";
import { formatarDataCompleta, formatarDataLocal } from "@/utils/formatarData";

export default function Dashboard() {
  const { agendamentos = [], carregando, erro, recarregar } = useAgendamentos();
  const [dataSelecionada, setDataSelecionada] = useState<Date | null>(null);
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const [statusSelecionado, setStatusSelecionado] = useState<string>("TODOS");

  const proximosAgendamentos = useMemo(() => {
    if (!Array.isArray(agendamentos) || agendamentos.length === 0) return [];

    const agora = new Date();
    const termo = termoPesquisa.toLowerCase();
    const filtroStatus = statusSelecionado.toLowerCase();

    return agendamentos
      .flatMap((item) => {
        if (!item) return [];

        const dados = obterDadosAgendamento(item);
        return [
          { item, dados, data: formatarDataLocal(dados.dataAgendamento) },
        ];
      })
      .filter(({ item, dados, data }) => {
        if (Number.isNaN(data.getTime())) return false;

        if (
          statusSelecionado !== "TODOS" &&
          dados.classeStatus !== filtroStatus
        ) {
          return false;
        }

        if (termo) {
          const corresponde = [
            item.nomeCliente,
            item.nomeServico,
            dados.equipeExibida,
          ].some((valor) => valor?.toLowerCase().includes(termo));
          if (!corresponde) return false;
        }

        if (dataSelecionada) {
          return (
            data.getFullYear() === dataSelecionada.getFullYear() &&
            data.getMonth() === dataSelecionada.getMonth() &&
            data.getDate() === dataSelecionada.getDate()
          );
        }

        if (statusSelecionado !== "TODOS") return true;

        return data >= agora;
      })
      .sort((a, b) => a.data.getTime() - b.data.getTime())
      .map(({ item }) => item);
  }, [agendamentos, dataSelecionada, termoPesquisa, statusSelecionado]);

  const temFiltroAtivo = Boolean(
    dataSelecionada || termoPesquisa || statusSelecionado !== "TODOS",
  );

  const limparFiltros = () => {
    setDataSelecionada(null);
    setTermoPesquisa("");
    setStatusSelecionado("TODOS");
  };

  const renderListaAgendamentos = () => {
    if (carregando) {
      return (
        <EstadoCarregando mensagem="Carregando próximos agendamentos..." />
      );
    }

    if (erro) {
      return <EstadoErro mensagem={erro} aoTentarNovamente={recarregar} />;
    }

    if (proximosAgendamentos.length === 0) {
      return (
        <div className="flex_c gap-2">
          <h5>
            {temFiltroAtivo
              ? "Nenhum agendamento encontrado com os filtros aplicados."
              : "Nenhum agendamento futuro encontrado."}
          </h5>
          {temFiltroAtivo && (
            <Button icon="delete" variant="secondary" onClick={limparFiltros}>
              Limpar filtros
            </Button>
          )}
        </div>
      );
    }

    return proximosAgendamentos.map((item) => {
      const { equipeExibida } = obterDadosAgendamento(item);

      return (
        <CardProximoAgendamento
          key={item.agendamentoID}
          agendamento={item}
          nomeEquipe={equipeExibida}
        />
      );
    });
  };

  return (
    <Main responsive>
      <section className="grid gap-8 max_width">
        <div className="flex_c between gap-4 self-center">
          <Calendario
            agendamentos={Array.isArray(agendamentos) ? agendamentos : []}
            dataInicial={dataSelecionada}
            onSelectDate={setDataSelecionada}
          />

          <div className="flex between gap-3 flex-wrap">
            <Button icon="reschudule" variant="secondary" link="/reagendamento">
              Validar Reagendamentos
            </Button>
            <Button icon="add" link="/agendamento">
              Agendamento
            </Button>
          </div>
        </div>

        <article className="card_scroll gap-2 max_height">
          <div className="flex_c gap-2">
            <div className="flex between items-center gap-2 flex-wrap">
              <h3>
                {dataSelecionada
                  ? `Agendamentos de ${formatarDataCompleta(dataSelecionada)}`
                  : "Próximos Agendamentos..."}
                {!carregando && !erro && (
                  <small> ({proximosAgendamentos.length})</small>
                )}
              </h3>
              <Button
                icon="delete"
                variant="secondary"
                onClick={limparFiltros}
                disabled={!temFiltroAtivo}
              >
                Limpar filtros
              </Button>
            </div>
            <hr />
          </div>
          <Pesquisa
            value={termoPesquisa}
            onChange={(e) => setTermoPesquisa(e.target.value)}
            placeholder="Pesquisar agendamento..."
            opcoesStatus={OPCOES_STATUS_AGENDAMENTO}
            statusSelecionado={statusSelecionado}
            onChangeStatus={setStatusSelecionado}
            column
          />
          <div className="flex_c scroll gap-4">{renderListaAgendamentos()}</div>
        </article>
      </section>
    </Main>
  );
}
