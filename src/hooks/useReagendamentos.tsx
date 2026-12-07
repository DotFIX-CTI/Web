import { Erro } from "@/api/domainException";
import { useEffect, useState, useCallback } from "react";
import { EVENTO_REAGENDAMENTO } from "@/context/notificacoesContext";
import {
  Agendamento,
  ConfirmarReagendamentoDto,
  confirmarReagendamento,
  listarReagendamentosPendentes,
} from "@/api/agendamento";

export function useReagendamentos() {
  const [reagendamentos, setReagendamentos] = useState<Agendamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;

    listarReagendamentosPendentes()
      .then((dados) => {
        if (cancelado) return;
        setReagendamentos(Array.isArray(dados) ? dados : []);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (cancelado) return;
        Erro("Não foi possível carregar os reagendamentos.", error, setErro);
      })
      .finally(() => {
        if (cancelado) return;
        setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);

    try {
      const dados = await listarReagendamentosPendentes();
      const lista = Array.isArray(dados) ? dados : [];
      setReagendamentos(lista);
      return lista;
    } catch (error: unknown) {
      Erro("Não foi possível carregar os reagendamentos.", error, setErro);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const aoSolicitar = () => {
      void recarregar();
    };

    window.addEventListener(EVENTO_REAGENDAMENTO, aoSolicitar);
    return () => window.removeEventListener(EVENTO_REAGENDAMENTO, aoSolicitar);
  }, [recarregar]);

  const confirmar = async (id: number, dados: ConfirmarReagendamentoDto) => {
    try {
      setErro(null);
      const atualizado = await confirmarReagendamento(id, dados);
      setReagendamentos((prev) =>
        prev.filter((item) => item.agendamentoID !== id),
      );
      return atualizado;
    } catch (error: unknown) {
      Erro("Não foi possível confirmar o reagendamento.", error, setErro);
      throw error;
    }
  };

  return {
    reagendamentos,
    carregando,
    erro,
    recarregar,
    confirmar,
  };
}
