"use client";

import Icon from "@/utils/icon";
import Input from "@/components/input";
import style from "./pesquisa.module.css";

export interface OpcaoStatus {
  label: string;
  value: string;
  className?: string;
  icon?: React.ComponentProps<typeof Icon>["name"];
}

type PesquisaProps = React.InputHTMLAttributes<HTMLInputElement> & {
  opcoesStatus?: OpcaoStatus[];
  statusSelecionado?: string;
  onChangeStatus?: (status: string) => void;
  iconOption?: boolean;
  column?: boolean;
};

export default function Pesquisa({
  placeholder = "Pesquisar...",
  className = "",
  opcoesStatus = [],
  statusSelecionado = "TODOS",
  iconOption = false,
  onChangeStatus,
  column,
  ...rest
}: PesquisaProps) {
  const mostrarFiltros = opcoesStatus.length > 0 && Boolean(onChangeStatus);

  const handleSelecionarStatus = (valor: string) => {
    if (!onChangeStatus) return;

    const jaEstaAtivo = statusSelecionado === valor;
    const proximoStatus = jaEstaAtivo && valor !== "TODOS" ? "TODOS" : valor;

    onChangeStatus(proximoStatus);
  };

  return (
    <div className={`${column ? "flex_c" : "center"} gap-2 ${className}`}>
      <div className={`container ${style.pesquisa}`}>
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
          className={`flex gap-2 ${!iconOption ? "flex_wrap" : ""}`}
          role="group"
          aria-label="Filtrar por status"
        >
          {opcoesStatus.map((opcao) => {
            const ativo = statusSelecionado === opcao.value;
            const mostrarApenasIcone = Boolean(iconOption && opcao.icon);

            return (
              <button
                key={opcao.value}
                type="button"
                aria-pressed={ativo}
                aria-label={opcao.label}
                title={opcao.label}
                onClick={() => handleSelecionarStatus(opcao.value)}
                className={`center gap-1 ${style.option} ${
                  opcao.className ? `${opcao.className}_bg` : ""
                } ${ativo ? style.option_ativo : style.option_inativo}`}
                style={{
                  padding: iconOption
                    ? "var(--size2)"
                    : "var(--size3) var(--size2)",
                }}
              >
                {opcao.icon && <Icon name={opcao.icon} size={20} />}
                {!mostrarApenasIcone && <span>{opcao.label}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
