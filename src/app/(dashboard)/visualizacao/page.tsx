"use client";

import Main from "@/utils/main";
import Card from "@/components/cards/card";
import {
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Agendamento } from "@/api/agendamento";
import { normalizarTexto } from "@/utils/formatarTexto";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { obterDadosAgendamento } from "@/utils/agendamento";
import { useVisualizacao } from "@/context/visualizacaoContext";
import { EstadoCarregando, EstadoErro } from "@/components/estado";
import style from "./visualizacao.module.css";

const LIMIAR_ARRASTO = 5;

export default function Visualizacao() {
  const { agendamentos, carregando, erro, recarregar } = useAgendamentos();
  const { termoBusca, apenasHistorico, statusFiltro } = useVisualizacao();

  const quadroRef = useRef<HTMLElement>(null);
  const arrastoRef = useRef<{
    ativo: boolean;
    inicioX: number;
    inicioY: number;
    scrollInicial: number;
  } | null>(null);
  const suprimirCliqueRef = useRef(false);
  const [arrastando, setArrastando] = useState(false);

  function aoPressionar(evento: ReactPointerEvent<HTMLElement>) {
    if (evento.pointerType !== "mouse" || evento.button !== 0) return;

    const quadro = quadroRef.current;
    if (!quadro) return;

    arrastoRef.current = {
      ativo: false,
      inicioX: evento.clientX,
      inicioY: evento.clientY,
      scrollInicial: quadro.scrollLeft,
    };
  }

  function aoMover(evento: ReactPointerEvent<HTMLElement>) {
    const arrasto = arrastoRef.current;
    const quadro = quadroRef.current;
    if (!arrasto || !quadro) return;

    const deslocamentoX = evento.clientX - arrasto.inicioX;
    const deslocamentoY = evento.clientY - arrasto.inicioY;

    if (!arrasto.ativo) {
      if (Math.hypot(deslocamentoX, deslocamentoY) < LIMIAR_ARRASTO) return;

      arrasto.ativo = true;
      quadro.setPointerCapture(evento.pointerId);
      setArrastando(true);
    }

    evento.preventDefault();
    quadro.scrollLeft = arrasto.scrollInicial - deslocamentoX;
  }

  function finalizarArrasto(evento: ReactPointerEvent<HTMLElement>) {
    const arrasto = arrastoRef.current;
    arrastoRef.current = null;
    if (!arrasto?.ativo) return;

    // O clique disparado logo após o arrasto não deve abrir o agendamento.
    suprimirCliqueRef.current = true;
    window.setTimeout(() => {
      suprimirCliqueRef.current = false;
    }, 0);

    const quadro = quadroRef.current;
    if (quadro?.hasPointerCapture(evento.pointerId)) {
      quadro.releasePointerCapture(evento.pointerId);
    }

    setArrastando(false);
  }

  function aoSairDoQuadro() {
    if (arrastoRef.current && !arrastoRef.current.ativo) {
      arrastoRef.current = null;
    }
  }

  function aoClicar(evento: ReactMouseEvent<HTMLElement>) {
    if (!suprimirCliqueRef.current) return;

    evento.preventDefault();
    evento.stopPropagation();
  }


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
          <EstadoCarregando pagina mensagem="Carregando agendamentos..." />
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
      <aside
        ref={quadroRef}
        className={`${style.visualizacao} ${arrastando ? style.arrastando : ""}`}
        onPointerDown={aoPressionar}
        onPointerMove={aoMover}
        onPointerUp={finalizarArrasto}
        onPointerCancel={finalizarArrasto}
        onPointerLeave={aoSairDoQuadro}
        onClickCapture={aoClicar}
        onDragStart={(evento) => evento.preventDefault()}
      >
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
