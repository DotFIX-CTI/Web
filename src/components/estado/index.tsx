"use client";

import Icon from "@/utils/icon";
import Button from "@/components/button";
import style from "./estado.module.css";

interface EstadoCarregandoProps {
  mensagem?: string;
  className?: string;
}

export function EstadoCarregando({
  mensagem = "Carregando...",
  className = "",
}: EstadoCarregandoProps) {
  return (
    <div
      className={`center_c gap-2 ${style.estado} ${className}`}
      role="status"
      aria-live="polite"
    >
      <Icon name="loading" size={32} className={style.spinner} />
      <p>{mensagem}</p>
    </div>
  );
}

interface EstadoErroProps {
  mensagem: string;
  aoTentarNovamente?: () => void;
  className?: string;
}

export function EstadoErro({
  mensagem,
  aoTentarNovamente,
  className = "",
}: EstadoErroProps) {
  return (
    <div className={`center_c gap-3 ${style.estado} ${className}`} role="alert">
      <div className="error_mensagem">{mensagem}</div>
      {aoTentarNovamente && (
        <Button icon="retry" variant="secondary" onClick={aoTentarNovamente}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
