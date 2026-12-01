"use client";

import Image from "next/image";
import Main from "@/utils/main";
import Input from "@/components/input";
import Button from "@/components/button";
import Pesquisa from "@/components/pesquisa";
import Select from "@/components/select";
import Calendario from "@/components/calendario";
import CardReagendamento from "@/components/cards/cardReagendamento";
import { useState, useMemo } from "react";
import { useEquipes } from "@/hooks/useEquipes";
import { useReagendamentos } from "@/hooks/useReagendamentos";
import { toastSucesso, toastErro } from "@/utils/toast";
import { formatarDataLocal, formatarDataEHora } from "@/utils/formatarData";
import { obterDadosAgendamento } from "@/utils/agendamento";
import { obterUrlImagem } from "@/api/funcionario";
import { obterUrlImagemEquipe } from "@/api/equipe";
import { Agendamento } from "@/api/agendamento";

interface ReagendamentoContentProps {
  idInicial?: number;
}

interface SelecaoReagendamento {
  origem: number | null;
  equipeID: string;
  data: Date | null;
  hora: string;
}

function formatarHoraSelecionada(data: Date): string {
  const horas = String(data.getHours()).padStart(2, "0");
  const minutos = String(data.getMinutes()).padStart(2, "0");
  return `${horas}:${minutos}`;
}

function criarSelecao(
  agendamento: Agendamento | null | undefined,
): SelecaoReagendamento {
  if (!agendamento) {
    return { origem: null, equipeID: "", data: null, hora: "09:00" };
  }

  const data = formatarDataLocal(agendamento.dataAgendamento);
  const dataValida = !Number.isNaN(data.getTime());

  return {
    origem: agendamento.agendamentoID,
    equipeID: agendamento.equipe
      ? String(agendamento.equipe.equipeID)
      : "",
    data: dataValida
      ? new Date(data.getFullYear(), data.getMonth(), data.getDate())
      : null,
    hora: dataValida ? formatarHoraSelecionada(data) : "09:00",
  };
}

function formatarDataHoraLocal(data: Date, hora: string): string {
  const [horaNumero = 0, minutoNumero = 0] = hora.split(":").map(Number);
  const dia = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate(),
    horaNumero,
    minutoNumero,
    0,
  );

  const ano = dia.getFullYear();
  const mes = String(dia.getMonth() + 1).padStart(2, "0");
  const diaMes = String(dia.getDate()).padStart(2, "0");
  const horas = String(dia.getHours()).padStart(2, "0");
  const minutos = String(dia.getMinutes()).padStart(2, "0");

  return `${ano}-${mes}-${diaMes}T${horas}:${minutos}:00`;
}

export default function ReagendamentoContent({
  idInicial,
}: ReagendamentoContentProps) {
  const { reagendamentos, carregando, confirmar } = useReagendamentos();
  const { equipes } = useEquipes();

  const [selecionadoId, setSelecionadoId] = useState<number | null>(
    typeof idInicial === "number" &&
      Number.isInteger(idInicial) &&
      idInicial > 0
      ? idInicial
      : null,
  );
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const [salvando, setSalvando] = useState(false);

  const reagendamentosFiltrados = useMemo(() => {
    const termo = termoPesquisa.toLowerCase();
    if (!termo) return reagendamentos;

    return reagendamentos.filter((a) => {
      const { equipeExibida } = obterDadosAgendamento(a);
      const nomeCliente = a.nomeCliente?.toLowerCase() || "";
      const nomeServico = a.nomeServico?.toLowerCase() || "";
      const nomeEq = equipeExibida.toLowerCase();

      return (
        nomeCliente.includes(termo) ||
        nomeServico.includes(termo) ||
        nomeEq.includes(termo)
      );
    });
  }, [reagendamentos, termoPesquisa]);

  const agendamentoAtivo = useMemo(() => {
    if (selecionadoId) {
      const encontrado = reagendamentos.find(
        (a) => a.agendamentoID === selecionadoId,
      );
      if (encontrado) return encontrado;
    }
    return reagendamentosFiltrados[0] || reagendamentos[0] || null;
  }, [selecionadoId, reagendamentos, reagendamentosFiltrados]);

  const dadosAtivos = useMemo(() => {
    if (!agendamentoAtivo) return null;
    return obterDadosAgendamento(agendamentoAtivo);
  }, [agendamentoAtivo]);

  const origemAtiva = agendamentoAtivo?.agendamentoID ?? null;
  const [selecao, setSelecao] = useState<SelecaoReagendamento>(() =>
    criarSelecao(null),
  );

  if (selecao.origem !== origemAtiva) {
    setSelecao(criarSelecao(agendamentoAtivo));
  }

  const equipeAtiva = useMemo(() => {
    if (!selecao.equipeID) return null;
    return equipes.find((e) => String(e.equipeID) === selecao.equipeID) || null;
  }, [selecao.equipeID, equipes]);

  const opcoesEquipes = useMemo(
    () =>
      equipes.map((equipe) => ({
        label: equipe.nomeEquipe,
        value: String(equipe.equipeID),
        imagem: obterUrlImagemEquipe(equipe.imgUrl, equipe.equipeID),
      })),
    [equipes],
  );

  const handleValidar = async () => {
    if (!agendamentoAtivo) return;

    const equipeID = Number(selecao.equipeID);
    if (!Number.isInteger(equipeID) || equipeID <= 0) {
      toastErro("Selecione a equipe que assumirá o atendimento.");
      return;
    }

    if (!selecao.data) {
      toastErro("Selecione a nova data do atendimento.");
      return;
    }

    if (!selecao.hora.trim()) {
      toastErro("Informe o novo horário do atendimento.");
      return;
    }

    const [horas, minutos] = selecao.hora.split(":").map(Number);
    if (!Number.isFinite(horas) || !Number.isFinite(minutos)) {
      toastErro("Informe o novo horário do atendimento.");
      return;
    }

    if (horas < 8 || horas > 17) {
      toastErro("O horário deve estar dentro do expediente (08:00 às 18:00).");
      return;
    }

    const diaSemana = selecao.data.getDay();
    if (diaSemana === 0 || diaSemana === 6) {
      toastErro("Não realizamos agendamentos aos finais de semana.");
      return;
    }

    const dataHora = new Date(
      selecao.data.getFullYear(),
      selecao.data.getMonth(),
      selecao.data.getDate(),
      horas,
      minutos,
      0,
    );

    if (dataHora.getTime() <= Date.now()) {
      toastErro("Selecione uma data e um horário futuros.");
      return;
    }

    try {
      setSalvando(true);
      await confirmar(agendamentoAtivo.agendamentoID, {
        equipeID,
        novaDataAgendamento: formatarDataHoraLocal(selecao.data, selecao.hora),
      });

      toastSucesso("Reagendamento confirmado com sucesso!");
      setSelecionadoId(null);
    } catch {
      // Mensagem de erro já exibida pelo hook useReagendamentos.
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <Main responsive>
        <h1>Carregando reagendamentos...</h1>
      </Main>
    );
  }

  const classeStatus = dadosAtivos?.classeStatus ?? "cancelado";

  return (
    <Main responsive>
      <section className="grid gap-12 max_width max_height">
        {agendamentoAtivo && dadosAtivos ? (
          <article className={`card between gap-6 ${classeStatus}`}>
            <div className="flex_c gap-1">
              <h1 className="upper">{agendamentoAtivo.nomeServico}</h1>
              {dadosAtivos.dataAgendamento && (
                <h4>{formatarDataEHora(dadosAtivos.dataAgendamento)}</h4>
              )}
              <p>
                {agendamentoAtivo.descricao ||
                  "Nenhuma descrição detalhada informada."}
              </p>
              {agendamentoAtivo.justificativaReagendamento && (
                <div className="flex_c gap-1">
                  <h4>Justificativa do reagendamento</h4>
                  <p>{agendamentoAtivo.justificativaReagendamento}</p>
                </div>
              )}
            </div>

            <div className="flex_c gap-1">
              <h4>Cliente & Contato</h4>
              <p>
                <strong>{agendamentoAtivo.nomeCliente}</strong>
                {agendamentoAtivo.telefoneCliente &&
                  ` • ${agendamentoAtivo.telefoneCliente}`}
                {agendamentoAtivo.emailCliente &&
                  ` • ${agendamentoAtivo.emailCliente}`}
              </p>
            </div>

            <div className="flex_c gap-4">
              <h3>
                {equipeAtiva?.nomeEquipe || dadosAtivos.equipeExibida}
              </h3>

              <div className="flex_c gap-4">
                <Select
                  label="Equipe"
                  placeholder="Selecione a equipe"
                  options={opcoesEquipes}
                  value={selecao.equipeID}
                  onChange={(valor: string) =>
                    setSelecao((prev) => ({ ...prev, equipeID: valor }))
                  }
                  required
                />

                <Calendario
                  compact
                  dataInicial={selecao.data}
                  onSelectDate={(novaData) =>
                    setSelecao((prev) => ({ ...prev, data: novaData }))
                  }
                />

                <Input
                  label="Horário"
                  type="time"
                  min="08:00"
                  max="17:00"
                  step={1800}
                  value={selecao.hora}
                  onChange={(e) =>
                    setSelecao((prev) => ({ ...prev, hora: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="flex_c gap-4">
                {equipeAtiva?.funcionarios &&
                equipeAtiva.funcionarios.length > 0 ? (
                  equipeAtiva.funcionarios.map((funcionario) => (
                    <div key={funcionario.funcionarioID} className="flex gap-2">
                      <Image
                        src={
                          obterUrlImagem(
                            funcionario.imgUrl,
                            funcionario.funcionarioID,
                          ) || "/img/user.png"
                        }
                        width={40}
                        height={40}
                        alt={`Foto de ${funcionario.nome}`}
                        className="user"
                        unoptimized
                      />
                      <div>
                        <h5>{funcionario.nome}</h5>
                        <p>{funcionario.email}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex gap-2">
                    <Image
                      src="/img/user.png"
                      width={40}
                      height={40}
                      alt="Foto de funcionário"
                      className="user"
                    />
                    <div>
                      <h5>Funcionários não vinculados</h5>
                      <p>Equipe em alocação</p>
                    </div>
                  </div>
                )}

                <Button
                  icon="save"
                  variant="attention"
                  onClick={handleValidar}
                  loading={salvando}
                  disabled={salvando}
                >
                  Validar Reagendamento
                </Button>
              </div>
            </div>
          </article>
        ) : (
          <article className="card center_c gap-4">
            <h2>Nenhum reagendamento pendente</h2>
            <p>Não há solicitações de reagendamento aguardando validação.</p>
          </article>
        )}

        <article className="card_scroll max_height">
          <Pesquisa
            value={termoPesquisa}
            onChange={(e) => setTermoPesquisa(e.target.value)}
            placeholder="Buscar por cliente, serviço ou equipe..."
          />
          <div className="flex_c scroll gap-6">
            {reagendamentosFiltrados.length === 0 ? (
              <p className="p-4 text-center">
                Nenhum reagendamento encontrado.
              </p>
            ) : (
              reagendamentosFiltrados.map((item) => {
                const { equipeExibida } = obterDadosAgendamento(item);

                return (
                  <CardReagendamento
                    key={item.agendamentoID}
                    agendamento={item}
                    nomeEquipe={equipeExibida}
                    ativo={
                      agendamentoAtivo?.agendamentoID === item.agendamentoID
                    }
                    onClick={() => setSelecionadoId(item.agendamentoID)}
                  />
                );
              })
            )}
          </div>
        </article>
      </section>
    </Main>
  );
}
