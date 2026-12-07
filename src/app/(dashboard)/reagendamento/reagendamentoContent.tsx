"use client";

import Image from "next/image";
import Main from "@/utils/main";
import Icon from "@/utils/icon";
import Input from "@/components/input";
import Button from "@/components/button";
import Select from "@/components/select";
import Pesquisa from "@/components/pesquisa";
import CardSugestao from "@/components/cards/cardSugestao";
import CardReagendamento from "@/components/cards/cardReagendamento";
import Calendario from "@/components/calendario";
import { useEquipes } from "@/hooks/useEquipes";
import { obterUrlImagem } from "@/api/funcionario";
import { obterUrlImagemEquipe } from "@/api/equipe";
import { useEffect, useMemo, useState } from "react";
import { DomainException } from "@/api/domainException";
import { toastSucesso, toastErro } from "@/utils/toast";
import { obterDadosAgendamento } from "@/utils/agendamento";
import { useReagendamentos } from "@/hooks/useReagendamentos";
import { useNotificacoes } from "@/context/notificacoesContext";
import { EstadoCarregando, EstadoErro } from "@/components/estado";
import {
  ehMesmoDia,
  formatarDataLocal,
  formatarDataEHora,
  formatarHoraData,
  inicioDoDia,
  montarDataHoraLocal,
} from "@/utils/formatarData";
import {
  Agendamento,
  CardSugestaoDto,
  SugestaoRequestDto,
  sugerir,
} from "@/api/agendamento";

interface ReagendamentoContentProps {
  idInicial?: number;
}

interface SelecaoReagendamento {
  origem: number | null;
  equipeID: string;
  data: Date | null;
  hora: string;
}

interface EstadoSugestoes {
  origem: number | null;
  lista: CardSugestaoDto[];
  erro: string | null;
  carregado: boolean;
}

function criarSelecao(
  agendamento: Agendamento | null | undefined,
): SelecaoReagendamento {
  if (!agendamento) {
    return { origem: null, equipeID: "", data: null, hora: "09:00" };
  }

  const data = formatarDataLocal(agendamento.dataAgendamento);
  const dataValida = !Number.isNaN(data.getTime());
  const hoje = inicioDoDia(new Date());
  const dataSelecionavel = dataValida && data.getTime() >= hoje.getTime();

  return {
    origem: agendamento.agendamentoID,
    equipeID: agendamento.equipe ? String(agendamento.equipe.equipeID) : "",
    // Datas passadas não são pré-selecionadas: o calendário abre no mês atual.
    data: dataSelecionavel
      ? new Date(data.getFullYear(), data.getMonth(), data.getDate())
      : null,
    hora: dataValida ? formatarHoraData(data) : "09:00",
  };
}

export default function ReagendamentoContent({
  idInicial,
}: ReagendamentoContentProps) {
  const { reagendamentos, carregando, erro, recarregar, confirmar } =
    useReagendamentos();
  const {
    equipes,
    carregando: carregandoEquipes,
    erro: erroEquipes,
    recarregar: recarregarEquipes,
  } = useEquipes();
  const { limparPendentes } = useNotificacoes();

  useEffect(() => {
    limparPendentes();
  }, [limparPendentes]);

  const [selecionadoId, setSelecionadoId] = useState<number | null>(
    typeof idInicial === "number" &&
      Number.isInteger(idInicial) &&
      idInicial > 0
      ? idInicial
      : null,
  );
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const [salvando, setSalvando] = useState(false);

  const dataMinima = useMemo(() => inicioDoDia(new Date()), []);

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
      const encontrado = reagendamentosFiltrados.find(
        (a) => a.agendamentoID === selecionadoId,
      );
      if (encontrado) return encontrado;
    }
    return reagendamentosFiltrados[0] ?? null;
  }, [selecionadoId, reagendamentosFiltrados]);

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

  const enderecoSugestao = useMemo<SugestaoRequestDto | null>(() => {
    if (!agendamentoAtivo) return null;

    const cep = (agendamentoAtivo.cep ?? "").replace(/\D/g, "");
    const logradouro = (agendamentoAtivo.logradouro ?? "").trim();
    const bairro = (agendamentoAtivo.bairro ?? "").trim();
    const cidade = (agendamentoAtivo.cidade ?? "").trim();
    const estado = (agendamentoAtivo.estado ?? "").trim();
    const numero = (agendamentoAtivo.numero ?? "").trim();

    if (cep.length !== 8 || !logradouro || !cidade || !estado) return null;

    return {
      cep,
      logradouro,
      bairro,
      cidade,
      estado,
      ...(numero ? { numero } : {}),
    };
  }, [agendamentoAtivo]);

  const [estadoSugestoes, setEstadoSugestoes] = useState<EstadoSugestoes>({
    origem: null,
    lista: [],
    erro: null,
    carregado: false,
  });

  if (estadoSugestoes.origem !== origemAtiva) {
    setEstadoSugestoes({
      origem: origemAtiva,
      lista: [],
      erro: null,
      carregado: false,
    });
  }

  useEffect(() => {
    if (!enderecoSugestao) return;

    let cancelado = false;

    sugerir(enderecoSugestao)
      .then((resultado) => {
        if (cancelado) return;

        const agora = Date.now();
        const lista = (
          Array.isArray(resultado.sugestoes) ? resultado.sugestoes : []
        ).filter((item) => {
          const data = formatarDataLocal(item.dataHoraSugerida);
          return !Number.isNaN(data.getTime()) && data.getTime() > agora;
        });

        setEstadoSugestoes({
          origem: origemAtiva,
          lista,
          erro: null,
          carregado: true,
        });
      })
      .catch((error: unknown) => {
        if (cancelado) return;

        setEstadoSugestoes({
          origem: origemAtiva,
          lista: [],
          erro: DomainException(
            error,
            "Não foi possível sugerir horários para este endereço.",
          ),
          carregado: true,
        });
      });

    return () => {
      cancelado = true;
    };
  }, [enderecoSugestao, origemAtiva]);

  const sugestoesHorario = useMemo(() => {
    if (estadoSugestoes.lista.length === 0) return [];

    const equipeSelecionada = Number(selecao.equipeID);
    const daEquipe = estadoSugestoes.lista.filter(
      (sugestao) => sugestao.equipeID === equipeSelecionada,
    );
    const base = daEquipe.length > 0 ? daEquipe : estadoSugestoes.lista;

    return [...base]
      .sort(
        (a, b) =>
          formatarDataLocal(a.dataHoraSugerida).getTime() -
          formatarDataLocal(b.dataHoraSugerida).getTime(),
      )
      .slice(0, 3);
  }, [estadoSugestoes.lista, selecao.equipeID]);

  const sugerindoOutraEquipe =
    sugestoesHorario.length > 0 &&
    sugestoesHorario.every(
      (sugestao) => String(sugestao.equipeID) !== selecao.equipeID,
    );

  const sugestaoEstaAtiva = (sugestao: CardSugestaoDto): boolean => {
    if (!selecao.data) return false;
    if (String(sugestao.equipeID) !== selecao.equipeID) return false;

    const data = formatarDataLocal(sugestao.dataHoraSugerida);
    if (Number.isNaN(data.getTime())) return false;

    return (
      ehMesmoDia(data, selecao.data) && formatarHoraData(data) === selecao.hora
    );
  };

  const aplicarSugestaoHorario = (sugestao: CardSugestaoDto) => {
    const data = formatarDataLocal(sugestao.dataHoraSugerida);
    if (Number.isNaN(data.getTime())) return;

    setSelecao((prev) => ({
      ...prev,
      equipeID: String(sugestao.equipeID),
      data: new Date(data.getFullYear(), data.getMonth(), data.getDate()),
      hora: formatarHoraData(data),
    }));
  };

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
        novaDataAgendamento: montarDataHoraLocal(selecao.data, selecao.hora),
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
        <EstadoCarregando mensagem="Carregando reagendamentos..." />
      </Main>
    );
  }

  if (erro) {
    return (
      <Main responsive>
        <EstadoErro mensagem={erro} aoTentarNovamente={recarregar} />
      </Main>
    );
  }

  const classeStatus = dadosAtivos?.classeStatus ?? "cancelado";

  return (
    <Main responsive>
      <section className="grid2 gap-12 max_width max_height">
        {agendamentoAtivo && dadosAtivos ? (
          <article
            className={`card grid grid-cols-1 lg:grid-cols-2 gap-8 ${classeStatus}`}
          >
            {/* Coluna Esquerda: Informações do agendamento, cliente e sugestões */}
            <div className="flex_c between gap-6">
              <div className="flex_c gap-4">
                <div className="flex_c gap-1">
                  <h1 className="upper">{agendamentoAtivo.nomeServico}</h1>
                  {dadosAtivos.dataAgendamento && (
                    <h4>{formatarDataEHora(dadosAtivos.dataAgendamento)}</h4>
                  )}
                  <p>
                    {agendamentoAtivo.descricao ||
                      "Nenhuma descrição detalhada informada."}
                  </p>
                </div>

                {agendamentoAtivo.justificativaReagendamento && (
                  <div className="flex_c gap-1">
                    <h4>Justificativa do reagendamento</h4>
                    <p>{agendamentoAtivo.justificativaReagendamento}</p>
                  </div>
                )}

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
              </div>

              <div className="flex_c gap-3">
                <div className="flex_c gap-3">
                  <div className="flex_c gap-2">
                    <div className="flex between gap-2">
                      <h4>Sugestão de horário</h4>
                      {equipeAtiva && <h5>{equipeAtiva.nomeEquipe}</h5>}
                    </div>

                    {!enderecoSugestao ? (
                      <p>
                        Endereço incompleto para gerar sugestões de horário.
                      </p>
                    ) : estadoSugestoes.erro ? (
                      <p>{estadoSugestoes.erro}</p>
                    ) : !estadoSugestoes.carregado ? (
                      <p>Buscando horários disponíveis...</p>
                    ) : sugestoesHorario.length === 0 ? (
                      <p>
                        Nenhum horário disponível encontrado para este endereço.
                      </p>
                    ) : (
                      <>
                        {sugerindoOutraEquipe && (
                          <p>
                            Sem horários para a equipe selecionada. Sugestões de
                            equipes próximas:
                          </p>
                        )}
                        <div className="grid gap-2">
                          {sugestoesHorario.map((sugestao) => (
                            <CardSugestao
                              key={`${sugestao.equipeID}-${sugestao.dataHoraSugerida}`}
                              dataHoraSugerida={sugestao.dataHoraSugerida}
                              nomeEquipe={sugestao.nomeEquipe}
                              motivoProximidade={sugestao.motivoProximidade}
                              distanciaKm={sugestao.distanciaKm}
                              ativo={sugestaoEstaAtiva(sugestao)}
                              onClick={() => aplicarSugestaoHorario(sugestao)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Coluna Direita: Inputs de reagendamento, calendário, equipe e ação */}
            <div className="flex_c between gap-6">
              <div className="flex_c gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex_c gap-1">
                    <Select
                      label="Equipe"
                      placeholder={
                        carregandoEquipes
                          ? "Carregando equipes..."
                          : "Selecione a equipe"
                      }
                      options={opcoesEquipes}
                      value={selecao.equipeID}
                      onChange={(valor: string) =>
                        setSelecao((prev) => ({ ...prev, equipeID: valor }))
                      }
                      required
                    />
                    {erroEquipes && (
                      <button
                        type="button"
                        className="small_txt self-start"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          color: "var(--error)",
                          textDecoration: "underline",
                        }}
                        onClick={recarregarEquipes}
                      >
                        <Icon name="retry" size={14} />
                        Não foi possível carregar as equipes. Tentar novamente
                      </button>
                    )}
                  </div>

                  <Input
                    label="Horário"
                    type="time"
                    min="08:00"
                    max="17:59"
                    step={1800}
                    value={selecao.hora}
                    onChange={(e) =>
                      setSelecao((prev) => ({ ...prev, hora: e.target.value }))
                    }
                    required
                  />
                </div>

                <Calendario
                  compact
                  dataInicial={selecao.data}
                  minDate={dataMinima}
                  desabilitarFinaisDeSemana
                  onSelectDate={(novaData) =>
                    setSelecao((prev) => ({ ...prev, data: novaData }))
                  }
                />

                <h3>{equipeAtiva?.nomeEquipe || dadosAtivos.equipeExibida}</h3>

                <div className="flex_c gap-3">
                  {equipeAtiva?.funcionarios &&
                  equipeAtiva.funcionarios.length > 0 ? (
                    equipeAtiva.funcionarios.map((funcionario) => (
                      <div
                        key={funcionario.funcionarioID}
                        className="flex gap-2"
                      >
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
                </div>
              </div>
            </div>
            <Button
              icon="save"
              variant="attention"
              onClick={handleValidar}
              loading={salvando}
              disabled={salvando}
            >
              Validar Reagendamento
            </Button>
          </article>
        ) : (
          <article className="card center_c gap-4">
            <h2>
              {reagendamentos.length > 0
                ? "Nenhum reagendamento encontrado"
                : "Nenhum reagendamento pendente"}
            </h2>
            <p>
              {reagendamentos.length > 0
                ? "Ajuste a busca para selecionar um atendimento."
                : "Não há solicitações de reagendamento aguardando validação."}
            </p>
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
