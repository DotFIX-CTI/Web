"use client";

import axios from "axios";
import { Erro } from "@/api/domainException";
import { useState, ChangeEvent, useCallback, useEffect, useRef } from "react";

export interface EnderecoCep {
  estado: string;
  rua: string;
  bairro: string;
  cidade: string;
  complemento: string;
  numero: string;
}

interface UseBuscarCepOptions {
  cepInicial?: string | null;
  enderecoInicial?: Partial<EnderecoCep> | null;
}

function formatarCep(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 8);
  return digitos.length > 5
    ? digitos.replace(/^(\d{5})(\d)/, "$1-$2")
    : digitos;
}

function montarEnderecoInicial(
  endereco?: Partial<EnderecoCep> | null,
): EnderecoCep {
  return {
    estado: (endereco?.estado ?? "").toUpperCase(),
    rua: endereco?.rua ?? "",
    bairro: endereco?.bairro ?? "",
    cidade: endereco?.cidade ?? "",
    complemento: endereco?.complemento ?? "",
    numero: endereco?.numero ?? "",
  };
}

export function useBuscarCep(opcoes: UseBuscarCepOptions = {}) {
  const [cep, setCep] = useState(() => formatarCep(opcoes.cepInicial ?? ""));
  const [endereco, setEndereco] = useState<EnderecoCep>(() =>
    montarEnderecoInicial(opcoes.enderecoInicial),
  );
  const [loadingCep, setLoadingCep] = useState(false);
  const [erro, setErro] = useState("");
  const consultaAtual = useRef(0);

  useEffect(() => () => {
    consultaAtual.current += 1;
  }, []);

  const buscarCep = useCallback(async (valorCep: string) => {
    const consulta = ++consultaAtual.current;
    const cleanCep = valorCep.replace(/\D/g, "");
    if (cleanCep.length !== 8) {
      setLoadingCep(false);
      return;
    }

    setLoadingCep(true);
    setErro("");

    try {
      const response = await axios.get(
        `https://viacep.com.br/ws/${cleanCep}/json/`,
      );
      if (consulta !== consultaAtual.current) return;
      const data = response.data;

      if (data.erro) {
        Erro("CEP não encontrado.", undefined, setErro);
        return;
      }

      setEndereco((prev) => ({
        ...prev,
        estado: data.uf ? data.uf.trim().toUpperCase() : "",
        rua: data.logradouro || "",
        bairro: data.bairro || "",
        cidade: data.localidade || "",
        complemento: data.complemento || prev.complemento,
      }));
    } catch (error: unknown) {
      if (consulta !== consultaAtual.current) return;
      Erro("Erro ao consultar o CEP.", error, setErro);
    } finally {
      if (consulta === consultaAtual.current) setLoadingCep(false);
    }
  }, []);

  const definirCep = useCallback((valor: string) => {
    consultaAtual.current += 1;
    setCep(formatarCep(valor));
    setErro("");
    setLoadingCep(false);
  }, []);

  const handleCepChange = useCallback(
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const valor = formatarCep(e.target.value);
      definirCep(valor);

      if (valor.replace(/\D/g, "").length === 8) {
        void buscarCep(valor);
      }
    },
    [buscarCep, definirCep],
  );

  const handleEnderecoChange = useCallback(
    (campo: keyof EnderecoCep, valor: string) => {
      setEndereco((prev) => ({ ...prev, [campo]: valor }));
    },
    [],
  );

  return {
    cep,
    endereco,
    loadingCep,
    erro,
    buscarCep,
    definirCep,
    handleCepChange,
    handleEnderecoChange,
  };
}
