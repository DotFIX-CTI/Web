"use client";

import Button from "@/components/button";
import style from "./estado.module.css";

interface EstadoCarregandoProps {
  mensagem?: string;
  /** Ocupa o espaço restante da página e centraliza (para carregamento de rota). */
  pagina?: boolean;
  className?: string;
}

export function EstadoCarregando({
  mensagem = "Carregando...",
  pagina = false,
  className = "",
}: EstadoCarregandoProps) {
  return (
    <div
      className={`center_c gap-3 animate-fade-in ${style.estado} ${
        pagina ? style.pagina : style.secao
      } ${className}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className={style.spinner} aria-hidden="true" />
      <p className={style.mensagem}>{mensagem}</p>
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
