"use client";

import Main from "@/utils/main";
import Button from "@/components/button";
import Pesquisa, { OpcaoStatus } from "@/components/pesquisa";
import Calendario from "@/components/calendario";
import CardProximoAgendamento from "@/components/cards/cardProximoAgendamento";
import { toastErro } from "@/utils/toast";
import { useState, useMemo } from "react";
import { parseDataLocal } from "@/utils/formatarData";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { obterDadosAgendamento } from "@/utils/agendamento";

import { Agendamento } from "@/api/agendamento";
import { resolverStatusAgendamento } from "@/hooks/useDadosAgendamentos";

const OPCOES_STATUS: OpcaoStatus[] = [
  { label: "Todos", value: "TODOS", className: "status_todos" },
  { label: "Concluído", value: "CONCLUIDO", className: "concluido" },
  { label: "Pendente", value: "PENDENTE", className: "pendente" },
  { label: "Atrasado", value: "ATRASADO", className: "atrasado" },
  { label: "Cancelado", value: "CANCELADO", className: "cancelado" },
];

export function correspondeAoStatus(
  agendamento: Agendamento,
  statusFiltro: string,
): boolean {
  if (!statusFiltro || statusFiltro === "TODOS") return true;

  const classe = resolverStatusAgendamento(agendamento);
  const statusId = agendamento.statusAgendamento?.statusAgendamentoID;
  const nomeStatus = (agendamento.statusAgendamento?.nomeStatus ?? "")
    .trim()
    .toLowerCase();
  const filtro = statusFiltro.trim().toLowerCase();

  if (filtro === "concluido" || filtro === "confirmado") {
    return (
      classe === "concluido" ||
      classe === "confirmado" ||
      statusId === 1 ||
      nomeStatus.includes("conclu") ||
      nomeStatus.includes("confirm") ||
      nomeStatus.includes("andamento")
    );
  }

  if (filtro === "pendente") {
    return (
      classe === "pendente" ||
      statusId === 2 ||
      statusId === 5 ||
      nomeStatus.includes("pendente") ||
      nomeStatus.includes("reagendamento")
    );
  }

  if (filtro === "atrasado") {
    return (
      classe === "atrasado" ||
      statusId === 3 ||
      nomeStatus.includes("atrasad")
    );
  }

  if (filtro === "cancelado") {
    return (
      classe === "cancelado" ||
      statusId === 4 ||
      nomeStatus.includes("cancel")
    );
  }

  return (
    classe.toLowerCase() === filtro ||
    nomeStatus === filtro ||
    String(statusId) === filtro
  );
}

export default function Dashboard() {
  const { agendamentos = [], carregando, erro, recarregar } = useAgendamentos();
  const [dataSelecionada, setDataSelecionada] = useState<Date | null>(null);
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const [statusSelecionado, setStatusSelecionado] = useState<string>("TODOS");

  const proximosAgendamentos = useMemo(() => {
    if (!Array.isArray(agendamentos) || agendamentos.length === 0) return [];

    const agora = new Date();
    const termo = termoPesquisa.trim().toLowerCase();

    return agendamentos
      .filter((item) => {
        if (!item) return false;

        if (!correspondeAoStatus(item, statusSelecionado)) {
          return false;
        }

        const { dataAgendamento, equipeExibida } = obterDadosAgendamento(item);
        const dataItem = parseDataLocal(dataAgendamento);

        if (Number.isNaN(dataItem.getTime())) {
          toastErro(`Agendamento com data inválida ignorado: ${item}`);
          return false;
        }

        if (termo) {
          const nomeCliente = item.nomeCliente?.toLowerCase() || "";
          const nomeServico = item.nomeServico?.toLowerCase() || "";
          const nomeEq = equipeExibida.toLowerCase();
          const batePesquisa =
            nomeCliente.includes(termo) ||
            nomeServico.includes(termo) ||
            nomeEq.includes(termo);
          if (!batePesquisa) return false;
        }

        if (dataSelecionada) {
          return (
            dataItem.getFullYear() === dataSelecionada.getFullYear() &&
            dataItem.getMonth() === dataSelecionada.getMonth() &&
            dataItem.getDate() === dataSelecionada.getDate()
          );
        }

        if (statusSelecionado !== "TODOS") {
          return true;
        }

        return dataItem >= agora;
      })
      .sort((a, b) => {
        const dataA = parseDataLocal(
          obterDadosAgendamento(a).dataAgendamento,
        ).getTime();
        const dataB = parseDataLocal(
          obterDadosAgendamento(b).dataAgendamento,
        ).getTime();
        return dataA - dataB;
      });
  }, [agendamentos, dataSelecionada, termoPesquisa, statusSelecionado]);

  const temFiltroAtivo = Boolean(
    dataSelecionada || termoPesquisa.trim() || statusSelecionado !== "TODOS",
  );

  const limparFiltros = () => {
    setDataSelecionada(null);
    setTermoPesquisa("");
    setStatusSelecionado("TODOS");
  };

  const renderListaAgendamentos = () => {
    if (carregando) {
      return <h5>Carregando próximos agendamentos...</h5>;
    }

    if (erro) {
      const mensagemSegura =
        typeof erro === "string" &&
        (erro.trim().startsWith("<!DOCTYPE") || erro.trim().startsWith("<html"))
          ? "Rota não encontrada ou resposta inesperada do servidor."
          : typeof erro === "string"
            ? erro
            : "Erro ao consultar a API.";

      return (
        <div className="flex_c gap-2">
          <h5>Não foi possível carregar os agendamentos.</h5>
          <p>{mensagemSegura}</p>
          <Button icon="loading" variant="secondary" onClick={recarregar}>
            Tentar novamente
          </Button>
        </div>
      );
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
          <div className="flex_c">
            <h2>
              {dataSelecionada
                ? `Agendamentos de ${dataSelecionada.toLocaleDateString("pt-BR")}`
                : "Próximos Agendamentos..."}
            </h2>
            <hr />
          </div>
          <Pesquisa
            value={termoPesquisa}
            onChange={(e) => setTermoPesquisa(e.target.value)}
            placeholder="Pesquisar agendamento..."
            opcoesStatus={OPCOES_STATUS}
            statusSelecionado={statusSelecionado}
            onChangeStatus={setStatusSelecionado}
          />
          <div className="flex_c scroll gap-4">{renderListaAgendamentos()}</div>
        </article>
      </section>
    </Main>
  );
}
