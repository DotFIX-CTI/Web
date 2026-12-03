"use client";

import Main from "@/utils/main";
import Card from "@/components/cards/card";
import { EstadoCarregando, EstadoErro } from "@/components/estado";
import { useMemo } from "react";
import { Agendamento } from "@/api/agendamento";
import { normalizarTexto } from "@/utils/formatarTexto";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { obterDadosAgendamento } from "@/utils/agendamento";
import { useVisualizacao } from "@/context/visualizacaoContext";
import style from "./visualizacao.module.css";

export default function Visualizacao() {
  const { agendamentos, carregando, erro, recarregar } = useAgendamentos();
  const { termoBusca, apenasHistorico, statusFiltro } = useVisualizacao();

  const agendamentosPorData = useMemo(() => {
    const busca = normalizarTexto(termoBusca);

    const inicioHoje = new Date();
    inicioHoje.setHours(0, 0, 0, 0);

    const filtrados = agendamentos.filter((item) => {
      if (statusFiltro !== "TODOS") {
        const statusId = String(
          item.statusAgendamento?.statusAgendamentoID ?? "",
        );
        if (statusId !== statusFiltro) {
          return false;
        }
      }

      const { dataAgendamento, equipeExibida } = obterDadosAgendamento(item);

      const dataItem = dataAgendamento ? new Date(dataAgendamento) : null;
      const ehPassado =
        dataItem && !Number.isNaN(dataItem.getTime())
          ? dataItem < inicioHoje
          : false;

      if (apenasHistorico ? !ehPassado : ehPassado) {
        return false;
      }

      if (busca) {
        const camposPesquisaveis = [
          equipeExibida,
          item.nomeServico,
          item.nomeCliente,
          item.descricao,
        ]
          .filter(Boolean)
          .map((valor) => normalizarTexto(String(valor)));

        const corresponde = camposPesquisaveis.some((campo) =>
          campo.includes(busca),
        );
        if (!corresponde) return false;
      }

      return true;
    });

    const direcao = apenasHistorico ? -1 : 1;

    const ordenados = [...filtrados].sort((a, b) => {
      const dataA = obterDadosAgendamento(a).dataAgendamento;
      const dataB = obterDadosAgendamento(b).dataAgendamento;
      return (new Date(dataA).getTime() - new Date(dataB).getTime()) * direcao;
    });

    return ordenados.reduce<Record<string, Agendamento[]>>((acc, item) => {
      const { dataFormatada } = obterDadosAgendamento(item);
      const chaveData = dataFormatada || "Sem data";

      if (!acc[chaveData]) {
        acc[chaveData] = [];
      }

      acc[chaveData].push(item);
      return acc;
    }, {});
  }, [agendamentos, termoBusca, apenasHistorico, statusFiltro]);

  const secoes = Object.entries(agendamentosPorData);
  const temFiltroAtivo = Boolean(
    termoBusca || apenasHistorico || statusFiltro !== "TODOS",
  );

  if (carregando || erro || secoes.length === 0) {
    return (
      <Main row className={`${style.container}`}>
        {carregando ? (
          <EstadoCarregando mensagem="Carregando agendamentos..." />
        ) : erro ? (
          <EstadoErro mensagem={erro} aoTentarNovamente={recarregar} />
        ) : (
          <h1>
            {temFiltroAtivo
              ? "Nenhum agendamento corresponde ao filtro."
              : "Nenhum agendamento encontrado."}
          </h1>
        )}
      </Main>
    );
  }

  return (
    <Main className={`${style.container}`}>
      <aside className={style.visualizacao}>
        {secoes.map(([data, listaDoDia]) => (
          <div className={style.secao} key={data}>
            <h2 className={style.data}>{data}</h2>
            <div className={style.scroll_secao}>
              {listaDoDia.map((agendamento) => {
                const { equipeExibida } = obterDadosAgendamento(agendamento);

                return (
                  <Card
                    key={agendamento.agendamentoID}
                    agendamento={agendamento}
                    nomeEquipe={equipeExibida}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </aside>
    </Main>
  );
}
