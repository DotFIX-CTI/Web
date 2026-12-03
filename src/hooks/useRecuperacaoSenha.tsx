"use client";

import { useState } from "react";
import { Erro } from "@/api/domainException";
import {
  redefinirSenha,
  solicitarCodigoRecuperacao,
} from "@/api/recuperacaoSenha";
import { toastInfo, toastSucesso } from "@/utils/toast";

const CODIGO_TAMANHO = 6;
const SENHA_MIN = 6;
const SENHA_MAX = 32;

export function useRecuperacaoSenha() {
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  function limparErro() {
    setErro(null);
  }

  async function enviarCodigo(): Promise<boolean> {
    setErro(null);

    if (!email.trim()) {
      Erro("Informe seu e-mail corporativo.", undefined, setErro);
      return false;
    }

    setLoading(true);

    try {
      await solicitarCodigoRecuperacao(email.trim());
      toastInfo(
        "Se o e-mail estiver cadastrado, um código de recuperação foi enviado. Verifique também a caixa de spam.",
      );
      return true;
    } catch (error: unknown) {
      Erro(
        "Não foi possível solicitar o código de recuperação.",
        error,
        setErro,
      );
      return false;
    } finally {
      setLoading(false);
    }
  }

  function validarCodigo(): boolean {
    setErro(null);

    if (!new RegExp(`^\\d{${CODIGO_TAMANHO}}$`).test(codigo)) {
      Erro(
        `Informe o código de ${CODIGO_TAMANHO} dígitos recebido por e-mail.`,
        undefined,
        setErro,
      );
      return false;
    }

    return true;
  }

  async function redefinir(): Promise<boolean> {
    setErro(null);

    if (!new RegExp(`^\\d{${CODIGO_TAMANHO}}$`).test(codigo)) {
      Erro(
        `Informe o código de ${CODIGO_TAMANHO} dígitos recebido por e-mail.`,
        undefined,
        setErro,
      );
      return false;
    }

    if (novaSenha.length < SENHA_MIN || novaSenha.length > SENHA_MAX) {
      Erro(
        `A senha deve ter entre ${SENHA_MIN} e ${SENHA_MAX} caracteres.`,
        undefined,
        setErro,
      );
      return false;
    }

    if (novaSenha !== confirmarSenha) {
      Erro("A confirmação de senha não confere.", undefined, setErro);
      return false;
    }

    setLoading(true);

    try {
      await redefinirSenha(email.trim(), codigo, novaSenha);
      setCodigo("");
      setNovaSenha("");
      setConfirmarSenha("");
      toastSucesso("Senha alterada com sucesso! Faça login com a nova senha.");
      return true;
    } catch (error: unknown) {
      Erro("Não foi possível redefinir a senha.", error, setErro);
      return false;
    } finally {
      setLoading(false);
    }
  }

  return {
    email,
    setEmail,
    codigo,
    setCodigo,
    novaSenha,
    setNovaSenha,
    confirmarSenha,
    setConfirmarSenha,
    loading,
    erro,
    limparErro,
    enviarCodigo,
    validarCodigo,
    redefinir,
  };
}
