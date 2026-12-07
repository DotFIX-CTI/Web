"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Input from "@/components/input";
import Button from "@/components/button";
import Icon from "@/utils/icon";
import style from "./agendamento.module.css";

const MIN_MENSAGEM = 10;
const MAX_MENSAGEM = 2000;

interface PopupAgendamentoProps {
  aberto: boolean;
  carregando: boolean;
  erro?: string | null;
  onFechar: () => void;
  onLimparErro?: () => void;
  onEnviar: (mensagem: string) => Promise<void> | void;
}

export default function PopupAgendamento({
  aberto,
  carregando,
  erro,
  onFechar,
  onLimparErro,
  onEnviar,
}: PopupAgendamentoProps) {
  const [mensagem, setMensagem] = useState("");
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const fechar = useCallback(() => {
    if (carregando) return;
    onFechar();
  }, [carregando, onFechar]);

  useEffect(() => {
    if (!aberto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const aoPressionarTecla = (event: KeyboardEvent) => {
      if (event.key === "Escape") fechar();
    };

    document.addEventListener("keydown", aoPressionarTecla);

    return () => {
      document.removeEventListener("keydown", aoPressionarTecla);
      document.body.style.overflow = overflowAnterior;
    };
  }, [aberto, fechar]);

  const enviar = () => {
    const texto = mensagem.trim();

    if (texto.length < MIN_MENSAGEM) {
      setErroLocal(
        `Descreva o atendimento com pelo menos ${MIN_MENSAGEM} caracteres.`,
      );
      return;
    }

    setErroLocal(null);
    void onEnviar(texto);
  };

  if (!aberto || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={style.popupOverlay}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) fechar();
      }}
    >
      <article
        className={`card gap-4 ${style.popup}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="autofill-titulo"
      >
        <div className={`flex between ${style.popupCabecalho}`}>
          <div>
            <h3 id="autofill-titulo">Preenchimento automático</h3>
            <p className={style.popupAjuda}>
              Descreva o atendimento em texto livre. A IA preenche os campos e
              você revisa antes de salvar.
            </p>
          </div>
          <button
            type="button"
            className={style.popupFechar}
            onClick={fechar}
            disabled={carregando}
            aria-label="Fechar preenchimento automático"
          >
            <Icon name="cancel" size={20} />
          </button>
        </div>

        <Input
          label="Mensagem do cliente"
          labelIcon="ai"
          textarea
          placeholder="Ex.: João precisa instalar um ar-condicionado em 03/12/2026 às 14h, na Rua das Flores, 120, Centro, São Paulo - SP, CEP 01001-000."
          value={mensagem}
          onChange={(event) => {
            setMensagem(event.target.value);
            setErroLocal(null);
            onLimparErro?.();
          }}
          maxLength={MAX_MENSAGEM}
          autoFocus
        />

        <span className={style.popupContador}>
          {mensagem.trim().length}/{MAX_MENSAGEM}
        </span>

        {(erroLocal || erro) && (
          <span className="input_mensagem" role="alert">
            {erroLocal ?? erro}
          </span>
        )}

        <div className={`flex gap-4 ${style.popupAcoes}`}>
          <Button
            type="button"
            icon="send"
            onClick={enviar}
            loading={carregando}
            disabled={carregando || mensagem.trim().length < MIN_MENSAGEM}
          >
            Preencher formulário
          </Button>
          <Button
            type="button"
            icon="cancel"
            variant="secondary"
            onClick={fechar}
            disabled={carregando}
          >
            Fechar
          </Button>
        </div>
      </article>
    </div>,
    document.body,
  );
}
