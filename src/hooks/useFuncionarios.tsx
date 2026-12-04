"use client";

import { Erro } from "@/api/domainException";
import { useEffect, useState, useCallback } from "react";
import { Funcionario, listarFuncionarios } from "@/api/funcionario";

export function useFuncionarios() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;

    listarFuncionarios()
      .then((dados) => {
        if (cancelado) return;
        setFuncionarios(Array.isArray(dados) ? dados : []);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (cancelado) return;
        Erro("Erro ao carregar os funcionários.", error, setErro);
      })
      .finally(() => {
        if (cancelado) return;
        setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [tentativa]);

  const recarregar = useCallback(() => {
    setCarregando(true);
    setErro(null);
    setTentativa((valor) => valor + 1);
  }, []);

  return {
    funcionarios,
    carregando,
    erro,
    recarregar,
  };
}
