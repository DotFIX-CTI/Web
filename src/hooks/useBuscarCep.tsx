"use client";

import axios from "axios";
import { Erro } from "@/api/domainException";
import { useState, ChangeEvent, useCallback } from "react";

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

  const buscarCep = useCallback(async (valorCep: string) => {
    const cleanCep = valorCep.replace(/\D/g, "");
    if (cleanCep.length !== 8) return;

    setLoadingCep(true);
    setErro("");

    try {
      const response = await axios.get(
        `https://viacep.com.br/ws/${cleanCep}/json/`,
      );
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
      Erro("Erro ao consultar o CEP.", error, setErro);
    } finally {
      setLoadingCep(false);
    }
  }, []);

  const definirCep = useCallback((valor: string) => {
    setCep(formatarCep(valor));
    setErro("");
  }, []);

  const handleCepChange = useCallback(
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const valor = formatarCep(e.target.value);
      setCep(valor);
      setErro("");

      if (valor.replace(/\D/g, "").length === 8) {
        void buscarCep(valor);
      }
    },
    [buscarCep],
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
