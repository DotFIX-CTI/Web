"use client";

import Icon from "@/utils/icon";
import { useMemo, useState } from "react";
import { Agendamento } from "@/api/agendamento";
import {
  chaveDia,
  ehMesmoDia,
  formatarDataLocal,
  inicioDoDia,
} from "@/utils/formatarData";
import { ClasseStatus, resolverClasseStatusAgendamento } from "@/utils/status";
import {
  obterDiasDoMesPorSemana,
  Semana,
  StatusType,
} from "@/utils/calendario";
import style from "./calendario.module.css";

const COR_POR_STATUS: Record<ClasseStatus, string> = {
  concluido: "var(--success)",
  confirmado: "var(--success)",
  pendente: "var(--warning)",
  atrasado: "var(--error)",
  cancelado: "var(--cancel)",
};

const PRIORIDADE_STATUS: Record<ClasseStatus, number> = {
  atrasado: 0,
  pendente: 1,
  confirmado: 1,
  concluido: 2,
  cancelado: 3,
};

const ROTULO_STATUS: Record<ClasseStatus, string> = {
  concluido: "Concluído",
  confirmado: "Confirmado",
  pendente: "Pendente",
  atrasado: "Atrasado",
  cancelado: "Cancelado",
};

const ORDEM_STATUS: ClasseStatus[] = [
  "concluido",
  "pendente",
  "atrasado",
  "cancelado",
];

interface ResumoDia {
  total: number;
  statuses: ClasseStatus[];
}

interface CalendarioProps {
  compact?: boolean;
  className?: string;
  agendamentos?: Agendamento[];
  dataInicial?: Date | null;
  onSelectDate?: (data: Date | null) => void;
  /** Dias anteriores a esta data ficam desabilitados. */
  minDate?: Date | null;
  /** Bloqueia sábados e domingos (expediente comercial). */
  desabilitarFinaisDeSemana?: boolean;
  /** Força a legenda de cores (padrão: visível fora do modo compacto). */
  mostrarLegenda?: boolean;
}

function normalizarSelecao(data?: Date | null): Date | null {
  if (!data || Number.isNaN(data.getTime())) return null;
  return inicioDoDia(data);
}

function primeiroDiaDoMes(data: Date): Date {
  return new Date(data.getFullYear(), data.getMonth(), 1);
}

function rotuloData(data: Date): string {
  return data.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Calendario({
  compact = false,
  className = "",
  agendamentos = [],
  dataInicial = null,
  onSelectDate,
  minDate = null,
  desabilitarFinaisDeSemana = false,
  mostrarLegenda,
}: CalendarioProps) {
  const selecaoProp = normalizarSelecao(dataInicial);
  const chaveSelecao = selecaoProp ? chaveDia(selecaoProp) : "";

  const [selecao, setSelecao] = useState<Date | null>(() => selecaoProp);
  const [dataAtual, setDataAtual] = useState<Date>(() =>
    primeiroDiaDoMes(selecaoProp ?? new Date()),
  );
  const [ultimaChaveSelecao, setUltimaChaveSelecao] = useState(chaveSelecao);

  // Sincroniza a seleção externa durante a renderização (padrão React
  // para estado derivado de props), sem efeitos e sem render extra.
  if (ultimaChaveSelecao !== chaveSelecao) {
    setUltimaChaveSelecao(chaveSelecao);
    setSelecao(selecaoProp);
    if (selecaoProp) setDataAtual(primeiroDiaDoMes(selecaoProp));
  }

  const ano = dataAtual.getFullYear();
  const mes = dataAtual.getMonth();

  const limiteInferior =
    minDate && !Number.isNaN(minDate.getTime()) ? inicioDoDia(minDate) : null;

  const hoje = new Date();
  const diasDoMes = obterDiasDoMesPorSemana(ano, mes);

  const resumoPorDia = useMemo(() => {
    const mapa = new Map<string, ResumoDia>();

    for (const agendamento of agendamentos) {
      if (!agendamento) continue;

      const data = formatarDataLocal(agendamento.dataAgendamento ?? "");
      if (Number.isNaN(data.getTime())) continue;

      const chave = chaveDia(data);
      const status = resolverClasseStatusAgendamento(agendamento);
      const resumo = mapa.get(chave);

      if (resumo) {
        resumo.total += 1;
        if (!resumo.statuses.includes(status)) resumo.statuses.push(status);
      } else {
        mapa.set(chave, { total: 1, statuses: [status] });
      }
    }

    for (const resumo of mapa.values()) {
      resumo.statuses.sort(
        (a, b) => PRIORIDADE_STATUS[a] - PRIORIDADE_STATUS[b],
      );
    }

    return mapa;
  }, [agendamentos]);

  const nomeMesBruto = dataAtual.toLocaleDateString("pt-BR", {
    month: "long",
  });
  const nomeMes = nomeMesBruto.charAt(0).toUpperCase() + nomeMesBruto.slice(1);

  const mesDoLimite = limiteInferior ? primeiroDiaDoMes(limiteInferior) : null;
  const voltarDesabilitado = Boolean(
    mesDoLimite && new Date(ano, mes, 1) <= mesDoLimite,
  );

  const mudarMes = (delta: number) => {
    setDataAtual((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const irParaHoje = () => {
    const hojeNormalizado = inicioDoDia(new Date());
    setDataAtual(primeiroDiaDoMes(hojeNormalizado));

    const fimDeSemana = hojeNormalizado.getDay() === 0 || hojeNormalizado.getDay() === 6;
    const antesDoLimite = limiteInferior
      ? hojeNormalizado.getTime() < limiteInferior.getTime()
      : false;

    if (antesDoLimite || (desabilitarFinaisDeSemana && fimDeSemana)) return;

    setSelecao(hojeNormalizado);
    onSelectDate?.(hojeNormalizado);
  };

  const handleCliqueDia = (data: Date) => {
    if (selecao && ehMesmoDia(data, selecao)) {
      setSelecao(null);
      onSelectDate?.(null);
      return;
    }

    setSelecao(data);
    onSelectDate?.(data);
  };

  const tamanhoIcone = compact ? 24 : 48;
  const exibirLegenda = mostrarLegenda ?? !compact;

  return (
    <div
      className={`${className} center_c ${
        compact ? `gap-4 ${style.compact}` : "gap-4"
      }`}
    >
      <div className={`center between ${style.cabecalho}`}>
        <button
          type="button"
          onClick={() => mudarMes(-1)}
          className={`${style.botao} ${style.left}`}
          disabled={voltarDesabilitado}
          aria-label="Mês anterior"
        >
          <Icon name="left" size={tamanhoIcone} />
        </button>

        <div className={style.tituloBloco}>
          <div className="flex" style={{ alignItems: "baseline" }}>
            <h1 className={compact ? style.tituloCompacto : "big_txt"}>
              {nomeMes}
            </h1>
            <h3 className={`self-end ${compact ? "" : style.ano}`}>, {ano}</h3>
          </div>
          <button type="button" className={style.hojeBotao} onClick={irParaHoje}>
            Hoje
          </button>
        </div>

        <button
          type="button"
          onClick={() => mudarMes(1)}
          className={`${style.botao} ${style.right}`}
          aria-label="Próximo mês"
        >
          <Icon name="right" size={tamanhoIcone} />
        </button>
      </div>

      <article className={style.calendario}>
        {Object.entries(Semana).map(([rawKey, value]) => {
          const key = rawKey as StatusType;
          const diasDaColuna = diasDoMes[key] || [];

          return (
            <div className={style.semana} key={key}>
              <h2>{compact ? value.charAt(0) : value}</h2>
              <div className={style.dias}>
                {diasDaColuna.map((item) => {
                  const data = item.data;
                  const resumo = data ? resumoPorDia.get(chaveDia(data)) : undefined;
                  const statuses = resumo?.statuses ?? [];

                  const estaSelecionado = Boolean(
                    data && selecao && ehMesmoDia(data, selecao),
                  );
                  const ehHoje = Boolean(data && ehMesmoDia(data, hoje));
                  const antesDoLimite = Boolean(
                    data &&
                      limiteInferior &&
                      data.getTime() < limiteInferior.getTime() &&
                      !estaSelecionado,
                  );
                  const fimDeSemana = Boolean(
                    data &&
                      desabilitarFinaisDeSemana &&
                      (data.getDay() === 0 || data.getDay() === 6) &&
                      !estaSelecionado,
                  );
                  const desabilitado =
                    !data || !item.mesAtual || antesDoLimite || fimDeSemana;

                  const corPrincipal =
                    item.mesAtual && statuses.length > 0
                      ? COR_POR_STATUS[statuses[0]]
                      : null;

                  const titulo = data ? rotuloData(data) : "";
                  const tituloCompleto = resumo
                    ? `${titulo} • ${resumo.total} agendamento(s)`
                    : titulo;

                  return (
                    <button
                      type="button"
                      className={[
                        style.dia,
                        !item.mesAtual ? style.outroMes : "",
                        corPrincipal ? style.comAgendamento : "",
                        estaSelecionado ? style.selecionado : "",
                        ehHoje ? style.hoje : "",
                        item.mesAtual && desabilitado
                          ? style.indisponivel
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      key={data ? chaveDia(data) : `${key}-${item.dia}`}
                      disabled={desabilitado}
                      onClick={() => data && handleCliqueDia(data)}
                      aria-label={tituloCompleto}
                      aria-pressed={estaSelecionado}
                      aria-current={ehHoje ? "date" : undefined}
                      title={tituloCompleto}
                      style={
                        corPrincipal && !estaSelecionado
                          ? {
                              backgroundColor: `color-mix(in srgb, ${corPrincipal} 20%, var(--background) 100%)`,
                            }
                          : undefined
                      }
                    >
                      <h4>{item.dia}</h4>
                      {resumo && item.mesAtual && (
                        <span className={style.marcadores} aria-hidden="true">
                          {statuses.map((status) => (
                            <span
                              key={status}
                              className={style.marcador}
                              style={{
                                backgroundColor: estaSelecionado
                                  ? "var(--white)"
                                  : COR_POR_STATUS[status],
                              }}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </article>

      {exibirLegenda && resumoPorDia.size > 0 && (
        <div className={style.legenda}>
          {ORDEM_STATUS.map((status) => (
            <span key={status} className={style.legendaItem}>
              <span
                className={style.marcador}
                style={{ backgroundColor: COR_POR_STATUS[status] }}
              />
              {ROTULO_STATUS[status]}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
