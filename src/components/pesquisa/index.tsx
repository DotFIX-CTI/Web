"use client";

import Input from "@/components/input";
import style from "./pesquisa.module.css";

export interface OpcaoStatus {
  label: string;
  value: string;
  className?: string;
}

type PesquisaProps = React.InputHTMLAttributes<HTMLInputElement> & {
  opcoesStatus?: OpcaoStatus[];
  statusSelecionado?: string;
  onChangeStatus?: (status: string) => void;
};

export default function Pesquisa({
  placeholder = "Pesquisar...",
  className = "",
  opcoesStatus = [],
  statusSelecionado = "TODOS",
  onChangeStatus,
  ...rest
}: PesquisaProps) {
  const mostrarFiltros = opcoesStatus.length > 0 && Boolean(onChangeStatus);

  return (
    <div className={`flex_c gap-2 ${className}`.trim()}>
      <div className={`container ${style.pesquisa}`.trim()}>
        <Input
          icon="search"
          type="text"
          className={style.pesquisa_input}
          placeholder={placeholder}
          aria-label={rest["aria-label"] ?? placeholder}
          {...rest}
        />
      </div>

      {mostrarFiltros && (
        <div
          className="flex gap-2 flex-wrap"
          role="group"
          aria-label="Filtrar por status"
        >
          {opcoesStatus.map((opcao) => {
            const ativo = statusSelecionado === opcao.value;

            return (
              <button
                key={opcao.value}
                type="button"
                aria-pressed={ativo}
                onClick={() => onChangeStatus?.(opcao.value)}
                className={`${style.option} ${opcao.className ?? ""}_bg ${
                  ativo ? style.option_ativo : style.option_inativo
                }`.trim()}
              >
                {opcao.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
