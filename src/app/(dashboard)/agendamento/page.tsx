"use client";

import Image from "next/image";
import Icon from "@/utils/icon";
import Main from "@/utils/main";
import Input from "@/components/input";
import Button from "@/components/button";
import Calendario from "@/components/calendario";
import Select, { Option } from "@/components/select";
import CardSugestao from "@/components/cards/cardSugestao";
import { estado } from "@/utils/estados";
import { useEquipes } from "@/hooks/useEquipes";
import { obterUrlImagem } from "@/api/funcionario";
import { obterUrlImagemEquipe } from "@/api/equipe";
import { useBuscarCep } from "@/hooks/useBuscarCep";
import { useAgendamento } from "@/hooks/useAgendamento";
import { useSearchParams, useRouter } from "next/navigation";
import { EstadoCarregando, EstadoErro } from "@/components/estado";
import { toastErro, toastInfo, toastSucesso } from "@/utils/toast";
import { DomainException, RequisicaoError } from "@/api/domainException";
import { formatarTelefone, normalizarTexto } from "@/utils/formatarTexto";
import {
  useState,
  useEffect,
  useMemo,
  useRef,
  Suspense,
  useCallback,
} from "react";

import {
  Agendamento as AgendamentoType,
  AtualizarAgendamentoPayload,
  CamposAutofillDto,
  CardSugestaoDto,
  CriarAgendamentoPayload,
  autofillAgendamento,
  cadastrarAgendamento,
  atualizarAgendamento,
  sugerir,
} from "@/api/agendamento";
import {
  ehMesmoDia,
  formatarData,
  formatarDataLocal,
  formatarHora,
  formatarHoraData,
  inicioDoDia,
  montarDataHoraLocal,
} from "@/utils/formatarData";
import PopupAgendamento from "./popup";
import style from "./agendamento.module.css";

const FALLBACK_AVATAR = "/img/user.png";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ROTULOS_CAMPOS_FALTANTES: Record<string, string> = {
  nomeCliente: "nome do cliente",
  nomeServico: "nome do serviço",
  cep: "CEP",
  logradouro: "logradouro",
  bairro: "bairro",
  cidade: "cidade",
  estado: "estado",
  dataAgendamento: "data e horário",
};

function obterDataAgendamento(valor?: string | null): Date | null {
  if (!valor) return null;
  const parsed = formatarDataLocal(valor);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function obterHoraAgendamento(valor?: string | null): string {
  return (valor && formatarHora(valor)) || "09:00";
}

type CampoFormulario =
  | "nomeCliente"
  | "emailCliente"
  | "telefoneCliente"
  | "nomeServico"
  | "descricao"
  | "cep"
  | "logradouro"
  | "bairro"
  | "cidade"
  | "estado"
  | "complemento"
  | "numero"
  | "equipe"
  | "dataAgendamento";

type ErrosCampos = Partial<Record<CampoFormulario, string>>;

const CAMPOS_ETAPA1E2: CampoFormulario[] = [
  "nomeCliente",
  "emailCliente",
  "telefoneCliente",
  "nomeServico",
  "descricao",
  "cep",
  "logradouro",
  "bairro",
  "cidade",
  "estado",
  "complemento",
  "numero",
];

const MAPA_CAMPOS_API: Record<string, CampoFormulario> = {
  nomecliente: "nomeCliente",
  emailcliente: "emailCliente",
  telefonecliente: "telefoneCliente",
  nomeservico: "nomeServico",
  descricao: "descricao",
  cep: "cep",
  logradouro: "logradouro",
  bairro: "bairro",
  cidade: "cidade",
  estado: "estado",
  complemento: "complemento",
  numero: "numero",
  equipeid: "equipe",
  dataagendamento: "dataAgendamento",
};

const opcoesEstados: Option[] = Object.entries(estado).map(([sigla, nome]) => ({
  label: nome,
  value: sigla.toUpperCase(),
}));

function normalizarEstado(valor?: string | null): string {
  const limpo = valor?.trim();
  if (!limpo) return "";

  const sigla = limpo.toLowerCase();
  if (sigla in estado) return sigla.toUpperCase();

  const alvo = normalizarTexto(limpo);
  const encontrado = Object.entries(estado).find(
    ([, nome]) => normalizarTexto(nome) === alvo,
  );

  return encontrado ? encontrado[0].toUpperCase() : limpo.toUpperCase();
}

function normalizarCampoApi(chave: string): CampoFormulario | undefined {
  const normalizada = chave.toLowerCase().replace(/[^a-z0-9]/g, "");

  const direto = MAPA_CAMPOS_API[normalizada];
  if (direto) return direto;

  if (normalizada.includes("nomecliente")) return "nomeCliente";
  if (normalizada.includes("email")) return "emailCliente";
  if (normalizada.includes("telefone") || normalizada.includes("celular")) {
    return "telefoneCliente";
  }
  if (normalizada.includes("servico")) return "nomeServico";
  if (normalizada.includes("descricao")) return "descricao";
  if (normalizada.includes("cep")) return "cep";
  if (normalizada.includes("logradouro") || normalizada.includes("rua")) {
    return "logradouro";
  }
  if (normalizada.includes("bairro")) return "bairro";
  if (normalizada.includes("cidade")) return "cidade";
  if (normalizada.includes("estado") || normalizada.includes("uf")) {
    return "estado";
  }
  if (normalizada.includes("complemento")) return "complemento";
  if (normalizada.includes("numero")) return "numero";
  if (normalizada.includes("equipe")) return "equipe";
  if (normalizada.includes("data")) return "dataAgendamento";

  return undefined;
}

function mapearErrosApi(campos: Record<string, string>): ErrosCampos {
  const erros: ErrosCampos = {};

  for (const [chave, mensagem] of Object.entries(campos)) {
    const campo = normalizarCampoApi(chave);
    if (campo && !erros[campo]) {
      erros[campo] = mensagem;
    }
  }

  return erros;
}

function Avatar({
  src,
  alt,
  size = 32,
}: {
  src?: string | null;
  alt: string;
  size?: number;
}) {
  const resolvido = src?.trim() || FALLBACK_AVATAR;
  const [estado, setEstado] = useState({ origem: src, atual: resolvido });

  if (estado.origem !== src) {
    setEstado({ origem: src, atual: resolvido });
  }

  return (
    <Image
      src={estado.atual}
      alt={alt}
      width={size}
      height={size}
      className="user"
      style={{ width: size, height: size }}
      unoptimized
      onError={() => {
        setEstado((prev) =>
          prev.atual === FALLBACK_AVATAR
            ? prev
            : { ...prev, atual: FALLBACK_AVATAR },
        );
      }}
    />
  );
}

interface FormularioAgendamentoProps {
  idEdicao: number;
  isReagendamento: boolean;
  agendamento?: AgendamentoType | null;
}

function FormularioAgendamento({
  idEdicao,
  isReagendamento,
  agendamento,
}: FormularioAgendamentoProps) {
  const router = useRouter();
  const timeoutTransicaoRef = useRef<number | null>(null);
  const autoSugestaoRef = useRef(false);

  const [fase, setFase] = useState<boolean>(isReagendamento);
  const [animandoSaida, setAnimandoSaida] = useState<"para3" | "para1" | null>(
    null,
  );
  const [salvando, setSalvando] = useState<boolean>(false);
  const [errosCampos, setErrosCampos] = useState<ErrosCampos>({});

  const {
    equipes,
    carregando: carregandoEquipes,
    erro: erroEquipes,
    recarregar: recarregarEquipes,
  } = useEquipes();

  const [nomeCliente, setNomeCliente] = useState(
    () => agendamento?.nomeCliente ?? "",
  );
  const [emailCliente, setEmailCliente] = useState(
    () => agendamento?.emailCliente ?? "",
  );
  const [telefoneCliente, setTelefoneCliente] = useState(
    () => agendamento?.telefoneCliente ?? "",
  );
  const [nomeServico, setNomeServico] = useState(
    () => agendamento?.nomeServico ?? "",
  );
  const [descricao, setDescricao] = useState(
    () => agendamento?.descricao ?? "",
  );
  const [equipeIdSelecionada, setEquipeIdSelecionada] = useState(() =>
    agendamento?.equipe?.equipeID ? String(agendamento.equipe.equipeID) : "",
  );
  const [dataDia, setDataDia] = useState<Date | null>(() =>
    obterDataAgendamento(agendamento?.dataAgendamento),
  );
  const [horaSelecionada, setHoraSelecionada] = useState(() =>
    obterHoraAgendamento(agendamento?.dataAgendamento),
  );
  const [sugestoes, setSugestoes] = useState<CardSugestaoDto[]>([]);
  const [erroSugestoes, setErroSugestoes] = useState<string | null>(null);
  const [chaveSugestoes, setChaveSugestoes] = useState<string | null>(null);
  const [popupAberto, setPopupAberto] = useState(false);
  const [autofillCarregando, setAutofillCarregando] = useState(false);
  const [autofillErro, setAutofillErro] = useState<string | null>(null);

  const opcoesCep = useMemo(
    () => ({
      cepInicial: agendamento?.cep ?? "",
      enderecoInicial: agendamento
        ? {
            estado: normalizarEstado(agendamento.estado),
            rua: agendamento.logradouro ?? "",
            bairro: agendamento.bairro ?? "",
            cidade: agendamento.cidade ?? "",
            complemento: agendamento.complemento ?? "",
            numero: agendamento.numero ?? "",
          }
        : null,
    }),
    [agendamento],
  );

  const {
    cep,
    endereco,
    loadingCep,
    erro: erroCep,
    buscarCep,
    definirCep,
    handleCepChange,
    handleEnderecoChange,
  } = useBuscarCep(opcoesCep);

  const ufAtual = (endereco.estado || "").trim().toUpperCase();

  const dataSelecionada = useMemo(
    () => (dataDia ? montarDataHoraLocal(dataDia, horaSelecionada) : ""),
    [dataDia, horaSelecionada],
  );

  const dataMinima = useMemo(() => inicioDoDia(new Date()), []);

  const sugestaoSelecionada = useCallback(
    (sugestao: CardSugestaoDto) => {
      if (!dataDia || String(sugestao.equipeID) !== equipeIdSelecionada) {
        return false;
      }

      const data = formatarDataLocal(sugestao.dataHoraSugerida);
      if (Number.isNaN(data.getTime())) return false;

      return (
        ehMesmoDia(data, dataDia) && formatarHoraData(data) === horaSelecionada
      );
    },
    [dataDia, equipeIdSelecionada, horaSelecionada],
  );

  const enderecoParaSugestao = useMemo(() => {
    const cepDigitos = cep.replace(/\D/g, "");
    if (cepDigitos.length !== 8) return null;

    const logradouro = endereco.rua.trim();
    const bairro = endereco.bairro.trim();
    const cidade = endereco.cidade.trim();
    const numero = endereco.numero.trim();

    if (!logradouro || !bairro || !cidade || !ufAtual) return null;

    return {
      cep: cepDigitos,
      logradouro,
      bairro,
      cidade,
      estado: ufAtual,
      ...(numero ? { numero } : {}),
    };
  }, [cep, endereco, ufAtual]);

  const chaveEnderecoSugestao = useMemo(
    () =>
      fase && enderecoParaSugestao
        ? `${fase}:${JSON.stringify(enderecoParaSugestao)}`
        : null,
    [fase, enderecoParaSugestao],
  );

  const carregandoSugestoes =
    chaveEnderecoSugestao !== null && chaveSugestoes !== chaveEnderecoSugestao;

  const limparErroCampo = useCallback((campo: CampoFormulario) => {
    setErrosCampos((prev) => {
      if (!(campo in prev)) return prev;
      const proximo = { ...prev };
      delete proximo[campo];
      return proximo;
    });
  }, []);

  const aplicarSugestao = useCallback(
    (sugestao: CardSugestaoDto) => {
      const data = formatarDataLocal(sugestao.dataHoraSugerida);

      if (!Number.isNaN(data.getTime())) {
        setDataDia(
          new Date(data.getFullYear(), data.getMonth(), data.getDate()),
        );
        setHoraSelecionada(
          `${String(data.getHours()).padStart(2, "0")}:${String(
            data.getMinutes(),
          ).padStart(2, "0")}`,
        );
      }

      setEquipeIdSelecionada(String(sugestao.equipeID));
      limparErroCampo("equipe");
      limparErroCampo("dataAgendamento");
    },
    [limparErroCampo],
  );

  useEffect(() => {
    if (!enderecoParaSugestao || chaveEnderecoSugestao === null) {
      return;
    }

    let cancelado = false;
    const chaveAtual = chaveEnderecoSugestao;

    sugerir(enderecoParaSugestao)
      .then((resultado) => {
        if (cancelado) return;

        const lista = Array.isArray(resultado.sugestoes)
          ? resultado.sugestoes
          : [];

        setSugestoes(lista);
        setErroSugestoes(null);
        setChaveSugestoes(chaveAtual);

        const deveSugerir = autoSugestaoRef.current;
        autoSugestaoRef.current = false;

        if (!deveSugerir) return;

        const agora = Date.now();
        const sugestao = lista.find((item) => {
          const data = formatarDataLocal(item.dataHoraSugerida);
          return !Number.isNaN(data.getTime()) && data.getTime() > agora;
        });

        if (!sugestao) return;

        aplicarSugestao(sugestao);
        toastSucesso(
          `Equipe ${sugestao.nomeEquipe} sugerida para ${formatarData(
            sugestao.dataHoraSugerida,
          )} às ${formatarHora(sugestao.dataHoraSugerida)}.`,
        );
      })
      .catch((error: unknown) => {
        if (cancelado) return;
        autoSugestaoRef.current = false;
        setSugestoes([]);
        setErroSugestoes(
          DomainException(
            error,
            "Não foi possível gerar sugestões de equipes.",
          ),
        );
        setChaveSugestoes(chaveAtual);
      });

    return () => {
      cancelado = true;
    };
  }, [enderecoParaSugestao, chaveEnderecoSugestao, aplicarSugestao]);

  // Limpa timers pendentes ao desmontar
  useEffect(() => {
    return () => {
      if (timeoutTransicaoRef.current !== null) {
        window.clearTimeout(timeoutTransicaoRef.current);
      }
    };
  }, []);

  const validarFormulario = useCallback((): ErrosCampos => {
    const erros: ErrosCampos = {};

    if (!nomeCliente.trim()) {
      erros.nomeCliente = "Informe o nome do cliente.";
    } else if (nomeCliente.trim().length > 100) {
      erros.nomeCliente = "O nome deve ter no máximo 100 caracteres.";
    }

    if (!emailCliente.trim()) {
      erros.emailCliente = "Informe o e-mail do cliente.";
    } else if (!EMAIL_REGEX.test(emailCliente.trim())) {
      erros.emailCliente = "Informe um e-mail válido.";
    }

    const telefoneDigitos = telefoneCliente.replace(/\D/g, "");
    if (!telefoneDigitos) {
      erros.telefoneCliente = "Informe o telefone do cliente.";
    } else if (telefoneDigitos.length < 10) {
      erros.telefoneCliente = "Informe um telefone válido com DDD.";
    }

    if (!nomeServico.trim()) {
      erros.nomeServico = "Informe o nome do serviço.";
    } else if (nomeServico.trim().length > 100) {
      erros.nomeServico = "O serviço deve ter no máximo 100 caracteres.";
    }

    const cepDigitos = cep.replace(/\D/g, "");
    if (!cepDigitos) {
      erros.cep = "Informe o CEP.";
    } else if (cepDigitos.length !== 8) {
      erros.cep = "Informe um CEP válido.";
    }

    if (!endereco.rua.trim()) erros.logradouro = "Informe a rua / logradouro.";
    if (!endereco.bairro.trim()) erros.bairro = "Informe o bairro.";
    if (!endereco.cidade.trim()) erros.cidade = "Informe a cidade.";
    if (!endereco.estado.trim()) erros.estado = "Selecione o estado.";
    if (!endereco.numero.trim()) {
      erros.numero = "Informe o número do endereço.";
    }

    const equipeNum = Number(equipeIdSelecionada);
    if (!Number.isInteger(equipeNum) || equipeNum <= 0) {
      erros.equipe = "Selecione uma equipe.";
    }

    if (!dataDia) {
      erros.dataAgendamento = "Selecione uma data para o agendamento.";
    } else if (!horaSelecionada.trim()) {
      erros.dataAgendamento = "Informe o horário do agendamento.";
    } else {
      const [horaNumero, minutoNumero] = horaSelecionada.split(":").map(Number);

      if (!Number.isFinite(horaNumero) || !Number.isFinite(minutoNumero)) {
        erros.dataAgendamento = "Informe o horário do agendamento.";
      } else if (horaNumero < 8 || horaNumero > 17) {
        erros.dataAgendamento =
          "O horário deve estar dentro do expediente (08:00 às 18:00).";
      } else if (dataDia.getDay() === 0 || dataDia.getDay() === 6) {
        erros.dataAgendamento =
          "Não realizamos agendamentos aos finais de semana.";
      } else if (!idEdicao || isReagendamento) {
        const dataHora = new Date(
          dataDia.getFullYear(),
          dataDia.getMonth(),
          dataDia.getDate(),
          horaNumero,
          minutoNumero,
          0,
        );

        if (dataHora.getTime() <= Date.now()) {
          erros.dataAgendamento = "Selecione uma data e um horário futuros.";
        }
      }
    }

    return erros;
  }, [
    nomeCliente,
    emailCliente,
    telefoneCliente,
    nomeServico,
    cep,
    endereco,
    equipeIdSelecionada,
    dataDia,
    horaSelecionada,
    idEdicao,
    isReagendamento,
  ]);

  const transicionarFase = useCallback(
    (novaFase: boolean, direcao: "para3" | "para1") => {
      if (fase === novaFase || animandoSaida) return;

      setAnimandoSaida(direcao);
      timeoutTransicaoRef.current = window.setTimeout(() => {
        timeoutTransicaoRef.current = null;
        setFase(novaFase);
        setAnimandoSaida(null);
      }, 250);
    },
    [fase, animandoSaida],
  );

  const irParaProximaEtapa = () => {
    const erros = validarFormulario();
    const errosEtapa: ErrosCampos = {};

    for (const campo of CAMPOS_ETAPA1E2) {
      if (erros[campo]) errosEtapa[campo] = erros[campo];
    }

    setErrosCampos(errosEtapa);
    const primeiroErro = Object.values(errosEtapa)[0];

    if (primeiroErro) {
      toastErro(primeiroErro);
      return;
    }

    autoSugestaoRef.current =
      Number.isNaN(idEdicao) && (!equipeIdSelecionada || !dataDia);

    transicionarFase(true, "para3");
  };

  const pularEtapa = () => {
    transicionarFase(true, "para3");
  };

  const voltarEtapaAnterior = () => {
    transicionarFase(false, "para1");
  };

  const opcoesEquipes: Option[] = useMemo(
    () =>
      equipes.map((equipe) => ({
        label: equipe.nomeEquipe,
        value: String(equipe.equipeID),
        imagem: obterUrlImagemEquipe(equipe.imgUrl),
      })),
    [equipes],
  );

  const equipeAtual = useMemo(
    () => equipes.find((eq) => String(eq.equipeID) === equipeIdSelecionada),
    [equipes, equipeIdSelecionada],
  );

  const imagemEquipeAtual = useMemo(
    () => obterUrlImagemEquipe(equipeAtual?.imgUrl),
    [equipeAtual],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const timer = window.setTimeout(() => {
      if (window.innerWidth <= 1400) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const targetId = fase ? "etapa3" : "etapa1";
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);

    return () => window.clearTimeout(timer);
  }, [fase]);

  const handleSalvar = async () => {
    if (salvando) return;

    const erros = validarFormulario();

    if (Object.keys(erros).length > 0) {
      setErrosCampos(erros);
      const primeiroErro = Object.values(erros)[0];
      if (primeiroErro) toastErro(primeiroErro);

      const temErroEtapa1e2 = CAMPOS_ETAPA1E2.some((campo) => erros[campo]);
      if (temErroEtapa1e2) {
        transicionarFase(false, "para1");
      }
      return;
    }

    setSalvando(true);

    const payload: CriarAgendamentoPayload = {
      nomeCliente: nomeCliente.trim(),
      emailCliente: emailCliente.trim(),
      telefoneCliente: telefoneCliente.trim(),
      nomeServico: nomeServico.trim(),
      descricao: descricao.trim(),
      cep,
      logradouro: endereco.rua.trim(),
      bairro: endereco.bairro.trim(),
      cidade: endereco.cidade.trim(),
      estado: endereco.estado.trim().toUpperCase(),
      complemento: endereco.complemento.trim(),
      numero: endereco.numero.trim(),
      equipeID: Number(equipeIdSelecionada),
      dataAgendamento: dataSelecionada,
    };

    try {
      if (idEdicao) {
        const updatePayload: AtualizarAgendamentoPayload = {
          ...payload,
          statusAgendamentoID:
            agendamento?.statusAgendamento?.statusAgendamentoID ?? 1,
        };

        await atualizarAgendamento(idEdicao, updatePayload);
        toastSucesso(
          isReagendamento
            ? "Agendamento reagendado com sucesso"
            : "Agendamento editado com sucesso",
        );
        router.push(`/detalheAgendamento/${idEdicao}`);
      } else {
        const novo = await cadastrarAgendamento(payload);

        if (!novo?.agendamentoID) {
          throw new Error("Não foi possível recuperar o agendamento criado.");
        }

        toastSucesso("Agendamento salvo com sucesso");
        router.push(`/detalheAgendamento/${novo.agendamentoID}`);
      }
    } catch (error: unknown) {
      const errosApi =
        error instanceof RequisicaoError
          ? mapearErrosApi(error.campos)
          : ({} as ErrosCampos);

      if (Object.keys(errosApi).length > 0) {
        setErrosCampos((prev) => ({ ...prev, ...errosApi }));
        const primeiroErro = Object.values(errosApi)[0];
        if (primeiroErro) toastErro(primeiroErro);

        const temErroEtapa1e2 = CAMPOS_ETAPA1E2.some(
          (campo) => errosApi[campo],
        );
        if (temErroEtapa1e2) {
          transicionarFase(false, "para1");
        }
      } else {
        toastErro(
          error instanceof Error
            ? error.message
            : "Não foi possível salvar o agendamento.",
        );
      }

      setSalvando(false);
    }
  };

  const abrirPopupIa = useCallback(() => {
    setAutofillErro(null);
    setPopupAberto(true);
  }, []);

  const fecharPopupIa = useCallback(() => {
    if (autofillCarregando) return;
    setPopupAberto(false);
  }, [autofillCarregando]);

  const limparErroAutofill = useCallback(() => setAutofillErro(null), []);

  const aplicarCamposIa = useCallback(
    (campos: CamposAutofillDto): boolean => {
      const limpo = (valor?: string | null) => (valor ?? "").trim();
      let aplicou = false;

      const nome = limpo(campos.nomeCliente);
      if (nome) {
        setNomeCliente(nome);
        limparErroCampo("nomeCliente");
        aplicou = true;
      }

      const email = limpo(campos.emailCliente);
      if (email) {
        setEmailCliente(email);
        limparErroCampo("emailCliente");
        aplicou = true;
      }

      const telefone = limpo(campos.telefoneCliente);
      if (telefone) {
        setTelefoneCliente(formatarTelefone(telefone));
        limparErroCampo("telefoneCliente");
        aplicou = true;
      }

      const servico = limpo(campos.nomeServico);
      if (servico) {
        setNomeServico(servico);
        limparErroCampo("nomeServico");
        aplicou = true;
      }

      const descricaoIa = limpo(campos.descricao);
      if (descricaoIa) {
        setDescricao(descricaoIa);
        limparErroCampo("descricao");
        aplicou = true;
      }

      const cepIa = limpo(campos.cep).replace(/\D/g, "");
      if (cepIa) {
        definirCep(cepIa);
        limparErroCampo("cep");
        aplicou = true;
      }

      const logradouro = limpo(campos.logradouro);
      if (logradouro) {
        handleEnderecoChange("rua", logradouro);
        limparErroCampo("logradouro");
        aplicou = true;
      }

      const bairro = limpo(campos.bairro);
      if (bairro) {
        handleEnderecoChange("bairro", bairro);
        limparErroCampo("bairro");
        aplicou = true;
      }

      const cidade = limpo(campos.cidade);
      if (cidade) {
        handleEnderecoChange("cidade", cidade);
        limparErroCampo("cidade");
        aplicou = true;
      }

      const estadoIa = normalizarEstado(limpo(campos.estado));
      if (estadoIa) {
        handleEnderecoChange("estado", estadoIa);
        limparErroCampo("estado");
        aplicou = true;
      }

      const complemento = limpo(campos.complemento);
      if (complemento) {
        handleEnderecoChange("complemento", complemento);
        limparErroCampo("complemento");
        aplicou = true;
      }

      const numero = limpo(campos.numero);
      if (numero) {
        handleEnderecoChange("numero", numero);
        limparErroCampo("numero");
        aplicou = true;
      }

      const dataBruta = limpo(campos.dataAgendamento);
      if (dataBruta) {
        const data = formatarDataLocal(dataBruta);

        if (!Number.isNaN(data.getTime())) {
          setDataDia(
            new Date(data.getFullYear(), data.getMonth(), data.getDate()),
          );

          const hora = data.getHours();
          if (hora >= 8 && hora <= 17) {
            setHoraSelecionada(
              `${String(hora).padStart(2, "0")}:${String(
                data.getMinutes(),
              ).padStart(2, "0")}`,
            );
          }

          limparErroCampo("dataAgendamento");
          aplicou = true;
        }
      }

      return aplicou;
    },
    [definirCep, handleEnderecoChange, limparErroCampo],
  );

  const handleAutofill = useCallback(
    async (mensagem: string) => {
      setAutofillCarregando(true);
      setAutofillErro(null);

      try {
        const resposta = await autofillAgendamento({
          message: mensagem,
          currentValues: {
            nomeCliente: nomeCliente.trim() || undefined,
            emailCliente: emailCliente.trim() || undefined,
            telefoneCliente: telefoneCliente.trim() || undefined,
            nomeServico: nomeServico.trim() || undefined,
            descricao: descricao.trim() || undefined,
            cep: cep.replace(/\D/g, "") || undefined,
            logradouro: endereco.rua.trim() || undefined,
            numero: endereco.numero.trim() || undefined,
            complemento: endereco.complemento.trim() || undefined,
            bairro: endereco.bairro.trim() || undefined,
            cidade: endereco.cidade.trim() || undefined,
            estado: ufAtual || undefined,
            dataAgendamento: dataDia ? dataSelecionada : undefined,
          },
        });

        const aplicou = aplicarCamposIa(resposta.campos ?? {});
        if (!aplicou) {
          setAutofillErro(
            "A IA não identificou dados na mensagem. Detalhe melhor o atendimento e tente novamente.",
          );
          return;
        }

        const faltantes = (resposta.missingFields ?? []).map(
          (campo) => ROTULOS_CAMPOS_FALTANTES[campo] ?? campo,
        );

        setPopupAberto(false);

        if (faltantes.length > 0) {
          toastInfo(
            `Campos preenchidos. Ainda faltam: ${faltantes.join(", ")}.`,
          );
        } else {
          toastSucesso(
            "Formulário preenchido automaticamente. Revise e salve.",
          );
        }
      } catch (error: unknown) {
        setAutofillErro(
          DomainException(
            error,
            "Não foi possível preencher o formulário com IA.",
          ),
        );
      } finally {
        setAutofillCarregando(false);
      }
    },
    [
      nomeCliente,
      emailCliente,
      telefoneCliente,
      nomeServico,
      descricao,
      cep,
      endereco,
      ufAtual,
      dataDia,
      dataSelecionada,
      aplicarCamposIa,
    ],
  );

  return (
    <>
      <section className={`flex ${style.containerEtapas}`}>
        <article
          id="etapa1"
          className={`card gap-6 between ${style.parte1} ${
            fase ? `${style.after} ${style.parte1Hidden}` : style.before
          } ${animandoSaida === "para3" ? style.fadeOut : ""}`}
        >
          <div className="flex_c gap-2">
            <div>
              <div className="flex between">
                <h2>1ª Etapa - Cliente</h2>
                <button
                  type="button"
                  onClick={abrirPopupIa}
                  className={`${style.botaoSugestao} gap-1`}
                >
                  <Icon name="ai" size={20} />
                  Sugestão da IA
                </button>
              </div>
              <hr />
            </div>
            <div className={style.grid_etapa1}>
              <Input
                label="Nome do Cliente"
                placeholder="Gustavo"
                icon="user"
                value={nomeCliente}
                onChange={(e) => {
                  setNomeCliente(e.target.value);
                  limparErroCampo("nomeCliente");
                }}
                required
                error={Boolean(errosCampos.nomeCliente)}
                errorMessage={errosCampos.nomeCliente}
                maxLength={100}
              />
              <Input
                label="Email"
                placeholder="email@email.com"
                icon="email"
                email
                value={emailCliente}
                onChange={(e) => {
                  setEmailCliente(e.target.value);
                  limparErroCampo("emailCliente");
                }}
                required
                error={Boolean(errosCampos.emailCliente)}
                errorMessage={errosCampos.emailCliente}
                maxLength={150}
              />
              <Input
                label="Telefone"
                placeholder="(11) 11111-1111"
                icon="whatsapp"
                value={telefoneCliente}
                onChange={(e) => {
                  setTelefoneCliente(formatarTelefone(e.target.value));
                  limparErroCampo("telefoneCliente");
                }}
                required
                error={Boolean(errosCampos.telefoneCliente)}
                errorMessage={errosCampos.telefoneCliente}
                maxLength={15}
              />
            </div>
          </div>

          <div className="flex_c gap-2">
            <div>
              <h2>2ª Etapa - Problema & Local</h2>
              <hr />
            </div>
            <div className={style.grid_etapa2}>
              <div className="flex_c gap-2">
                <Input
                  label="Nome do Serviço"
                  placeholder="Serviço de..."
                  icon="service"
                  value={nomeServico}
                  onChange={(e) => {
                    setNomeServico(e.target.value);
                    limparErroCampo("nomeServico");
                  }}
                  required
                  error={Boolean(errosCampos.nomeServico)}
                  errorMessage={errosCampos.nomeServico}
                  maxLength={100}
                />
                <Input
                  label="Descrição"
                  placeholder="Descrição do problema..."
                  textarea
                  value={descricao}
                  onChange={(e) => {
                    setDescricao(e.target.value);
                    limparErroCampo("descricao");
                  }}
                  error={Boolean(errosCampos.descricao)}
                  errorMessage={errosCampos.descricao}
                  maxLength={500}
                />
              </div>

              <div className="flex_c gap-2">
                <div className={style.grid_etapa2_1}>
                  <Input
                    label="CEP"
                    placeholder="11111-111"
                    icon="local"
                    loading={loadingCep}
                    maxLength={9}
                    value={cep}
                    onChange={(e) => {
                      handleCepChange(e);
                      limparErroCampo("cep");
                    }}
                    onBlur={() => buscarCep(cep)}
                    error={Boolean(erroCep) || Boolean(errosCampos.cep)}
                    errorMessage={errosCampos.cep ?? erroCep}
                  />
                  <div className={style.estadoWrapper}>
                    <div className={style.uf}>
                      <p>{ufAtual || "--"}</p>
                    </div>
                    <Select
                      label="Estado"
                      placeholder="Selecione o estado"
                      options={opcoesEstados}
                      value={ufAtual}
                      onChange={(valor: string) => {
                        handleEnderecoChange(
                          "estado",
                          valor.trim().toUpperCase(),
                        );
                        limparErroCampo("estado");
                      }}
                      required
                      error={Boolean(errosCampos.estado)}
                      errorMessage={errosCampos.estado}
                    />
                  </div>
                </div>

                <Input
                  label="Rua / Logradouro"
                  placeholder="Rua..."
                  icon="street"
                  value={endereco.rua}
                  onChange={(e) => {
                    handleEnderecoChange("rua", e.target.value);
                    limparErroCampo("logradouro");
                  }}
                  required
                  error={Boolean(errosCampos.logradouro)}
                  errorMessage={errosCampos.logradouro}
                  maxLength={100}
                />

                <div className={style.grid_etapa2_1}>
                  <Input
                    label="Bairro"
                    placeholder="Bairro..."
                    icon="map"
                    value={endereco.bairro}
                    onChange={(e) => {
                      handleEnderecoChange("bairro", e.target.value);
                      limparErroCampo("bairro");
                    }}
                    required
                    error={Boolean(errosCampos.bairro)}
                    errorMessage={errosCampos.bairro}
                    maxLength={100}
                  />
                  <Input
                    label="Cidade"
                    placeholder="Cidade..."
                    icon="city"
                    value={endereco.cidade}
                    onChange={(e) => {
                      handleEnderecoChange("cidade", e.target.value);
                      limparErroCampo("cidade");
                    }}
                    required
                    error={Boolean(errosCampos.cidade)}
                    errorMessage={errosCampos.cidade}
                    maxLength={100}
                  />
                </div>

                <div className={style.grid_etapa2_2}>
                  <Input
                    label="Complemento"
                    placeholder="Complemento..."
                    icon="complement"
                    value={endereco.complemento}
                    onChange={(e) => {
                      handleEnderecoChange("complemento", e.target.value);
                      limparErroCampo("complemento");
                    }}
                    error={Boolean(errosCampos.complemento)}
                    errorMessage={errosCampos.complemento}
                    maxLength={150}
                  />
                  <Input
                    label="Número"
                    placeholder="1111"
                    icon="number"
                    value={endereco.numero}
                    onChange={(e) => {
                      handleEnderecoChange("numero", e.target.value);
                      limparErroCampo("numero");
                    }}
                    required
                    error={Boolean(errosCampos.numero)}
                    errorMessage={errosCampos.numero}
                    maxLength={10}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className={style.botoes}>
            <Button
              icon="cancel"
              link="/dashboard"
              variant="secondary"
              className="self-end"
            >
              Cancelar
            </Button>
            <div className="flex_c gap-2">
              <button type="button" onClick={pularEtapa} disabled={fase}>
                Pular etapa
              </button>
              <Button
                type="button"
                icon="next"
                onClick={irParaProximaEtapa}
                disabled={fase}
                className={fase ? style.botaoOff : ""}
              >
                Próximo
              </Button>
            </div>
          </div>
        </article>

        <article
          id="etapa3"
          className={`card gap-4 between ${style.parte2} ${
            !fase ? `${style.display} ${style.parte2Hidden}` : ""
          } ${animandoSaida === "para1" ? style.fadeOut : ""}`}
        >
          <div>
            <h2>3ª Etapa - Equipe & Local</h2>
            <hr />
          </div>

          <div className={style.sugestao}>
            <div className={`flex_c between gap-4 ${style.colunaSugestao}`}>
              <div className="flex_c gap-3">
                <div className={style.selectEquipeBox}>
                  <Avatar
                    src={imagemEquipeAtual}
                    alt={equipeAtual?.nomeEquipe || "Equipe"}
                    size={40}
                  />
                  <div className="flex_c gap-1">
                    <Select
                      label="Equipe"
                      placeholder={
                        carregandoEquipes
                          ? "Carregando equipes..."
                          : "Selecione a equipe"
                      }
                      options={opcoesEquipes}
                      value={equipeIdSelecionada}
                      onChange={(valor: string) => {
                        setEquipeIdSelecionada(valor);
                        limparErroCampo("equipe");
                      }}
                      required
                      error={Boolean(errosCampos.equipe)}
                      errorMessage={errosCampos.equipe}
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
                </div>

                <div className="flex_c gap-2">
                  {equipeAtual?.funcionarios?.map((funcionario) => (
                    <div
                      key={funcionario.funcionarioID}
                      className={`center gap-2 ${style.funcionarioItem}`}
                    >
                      <Avatar
                        src={obterUrlImagem(
                          funcionario.imgUrl,
                          funcionario.funcionarioID,
                        )}
                        alt={funcionario.nome}
                      />
                      <div>
                        <h5>{funcionario.nome}</h5>
                        <p>{funcionario.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex_c gap-1">
                <Calendario
                  compact
                  dataInicial={dataDia}
                  minDate={dataMinima}
                  desabilitarFinaisDeSemana
                  onSelectDate={(novaData) => {
                    setDataDia(novaData);
                    limparErroCampo("dataAgendamento");
                  }}
                />
                {errosCampos.dataAgendamento && (
                  <span className="input_mensagem" role="alert">
                    {errosCampos.dataAgendamento}
                  </span>
                )}
              </div>
            </div>

            <div className="flex_c">
              <Input
                label="Horário"
                icon="log"
                type="time"
                min="08:00"
                max="17:59"
                step={1800}
                value={horaSelecionada}
                onChange={(e) => {
                  setHoraSelecionada(e.target.value);
                  limparErroCampo("dataAgendamento");
                }}
                required
              />
              <div className={`scroll ${style.sugestoesScroll}`}>
                <div className={style.sugestoesLista}>
                  {!enderecoParaSugestao ? (
                    <p className="p-4 text-center">
                      Preencha o endereço completo para receber sugestões.
                    </p>
                  ) : carregandoSugestoes ? (
                    <EstadoCarregando mensagem="Buscando sugestões..." />
                  ) : erroSugestoes ? (
                    <p className="p-4 text-center">{erroSugestoes}</p>
                  ) : sugestoes.length === 0 ? (
                    <p className="p-4 text-center">
                      Nenhuma sugestão de equipe e horário disponível.
                    </p>
                  ) : (
                    sugestoes.map((sugestao) => (
                      <CardSugestao
                        key={`${sugestao.equipeID}-${sugestao.dataHoraSugerida}`}
                        dataHoraSugerida={sugestao.dataHoraSugerida}
                        nomeEquipe={sugestao.nomeEquipe}
                        motivoProximidade={sugestao.motivoProximidade}
                        distanciaKm={sugestao.distanciaKm}
                        ativo={sugestaoSelecionada(sugestao)}
                        onClick={() => aplicarSugestao(sugestao)}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={style.botoes}>
            <Button
              type="button"
              icon="next"
              variant="secondary"
              onClick={voltarEtapaAnterior}
              disabled={!fase || salvando}
              className={`${style.botaoRotated} ${!fase ? style.botaoOff : ""}`}
            >
              Voltar
            </Button>
            <Button
              type="button"
              icon="save"
              onClick={handleSalvar}
              loading={salvando}
              disabled={salvando}
            >
              {salvando
                ? "Salvando..."
                : isReagendamento
                  ? "Reagendar"
                  : idEdicao
                    ? "Atualizar"
                    : "Salvar"}
            </Button>
          </div>
        </article>
      </section>
      <PopupAgendamento
        aberto={popupAberto}
        carregando={autofillCarregando}
        erro={autofillErro}
        onFechar={fecharPopupIa}
        onLimparErro={limparErroAutofill}
        onEnviar={handleAutofill}
      />
    </>
  );
}

function AgendamentoConteudo() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");
  const modo = searchParams.get("modo");
  const isReagendamento = modo === "reagendar";
  const idEdicao = idParam ? Number(idParam) : NaN;
  const idValido = Number.isInteger(idEdicao) && idEdicao > 0 ? idEdicao : NaN;

  const {
    agendamento,
    carregando: carregandoAgendamento,
    erro: erroAgendamento,
    recarregar: recarregarAgendamento,
  } = useAgendamento(idValido);

  if (!Number.isNaN(idValido) && carregandoAgendamento) {
    return (
      <Main>
        <EstadoCarregando mensagem="Carregando dados do agendamento..." />
      </Main>
    );
  }

  if (!Number.isNaN(idValido) && (erroAgendamento || !agendamento)) {
    return (
      <Main>
        <section className="center_c gap-4">
          <EstadoErro
            mensagem={erroAgendamento ?? "Agendamento não encontrado."}
            aoTentarNovamente={recarregarAgendamento}
          />
          <Button icon="cancel" link="/dashboard" variant="secondary">
            Voltar
          </Button>
        </section>
      </Main>
    );
  }

  const formKey = agendamento
    ? `edit-${agendamento.agendamentoID ?? idValido}-${isReagendamento ? "reag" : "norm"}`
    : `create-${isReagendamento ? "reag" : "norm"}`;

  return (
    <Main>
      <FormularioAgendamento
        key={formKey}
        idEdicao={idValido}
        isReagendamento={isReagendamento}
        agendamento={agendamento}
      />
    </Main>
  );
}

export default function Agendamento() {
  return (
    <Suspense
      fallback={
        <Main>
          <EstadoCarregando mensagem="Carregando..." />
        </Main>
      }
    >
      <AgendamentoConteudo />
    </Suspense>
  );
}
