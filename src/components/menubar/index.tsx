"use client";

import Link from "next/link";
import Icon from "@/utils/icon";
import Input from "@/components/input";
import Button from "@/components/button";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useVisualizacao } from "@/context/visualizacaoContext";
import { MAPA_STATUS_AGENDAMENTO_POR_ID } from "@/utils/status";
import style from "./menubar.module.css";

const OPCOES_STATUS = [
  { label: "Todos", value: "TODOS", className: "status_todos" },
  {
    label: "Concluído",
    value: "1",
    className: MAPA_STATUS_AGENDAMENTO_POR_ID[1],
  },
  {
    label: "Pendente",
    value: "2",
    className: MAPA_STATUS_AGENDAMENTO_POR_ID[2],
  },
  {
    label: "Atrasado",
    value: "3",
    className: MAPA_STATUS_AGENDAMENTO_POR_ID[3],
  },
  {
    label: "Cancelado",
    value: "4",
    className: MAPA_STATUS_AGENDAMENTO_POR_ID[4],
  },
  {
    label: "Aguardando Reagendamento",
    value: "5",
    className: MAPA_STATUS_AGENDAMENTO_POR_ID[5],
  },
];

export default function Menubar() {
  const pathname = usePathname();
  const isVisualizacao = pathname === "/visualizacao";
  const [filtroAberto, setFiltroAberto] = useState(false);

  const {
    buscaAberta,
    setBuscaAberta,
    termoBusca,
    setTermoBusca,
    apenasHistorico,
    setApenasHistorico,
    statusFiltro,
    setStatusFiltro,
  } = useVisualizacao();

  const handleToggleBusca = () => {
    setFiltroAberto(false);
    setBuscaAberta((prev) => {
      if (prev) setTermoBusca("");
      return !prev;
    });
  };

  const handleToggleFiltro = () => {
    setBuscaAberta(false);
    setFiltroAberto((prev) => !prev);
  };

  const handleSelecionarStatus = (valor: string) => {
    setStatusFiltro((atual) =>
      atual === valor && valor !== "TODOS" ? "TODOS" : valor,
    );
    setFiltroAberto(false);
  };

  const temFiltroStatus = statusFiltro !== "TODOS";

  return (
    <>
      <nav
        className={`${style.menubar} ${isVisualizacao ? style.menubarExtended : ""}`}
      >
        <div className={style.icons}>
          <Link
            href="/dashboard"
            aria-label="Início"
            aria-current={pathname === "/dashboard" ? "page" : undefined}
            className={`${style.option} ${pathname === "/dashboard" ? style.active : style.inactive}`}
          >
            <Icon name="home" />
          </Link>
          <Link
            href="/equipe"
            aria-label="Equipe"
            aria-current={pathname === "/equipe" ? "page" : undefined}
            className={`${style.option} ${pathname === "/equipe" ? style.active : style.inactive}`}
          >
            <Icon name="team" />
          </Link>
          <Link
            href="/agendamento"
            aria-label="Novo agendamento"
            aria-current={pathname === "/agendamento" ? "page" : undefined}
            className={`${style.option} ${pathname === "/agendamento" ? style.active : style.inactive}`}
          >
            <Icon name="add" />
          </Link>
          <Link
            href="/visualizacao"
            aria-label="Visualizar agendamentos"
            aria-current={isVisualizacao ? "page" : undefined}
            className={`${style.option} ${isVisualizacao ? style.active : style.inactive}`}
          >
            <Icon name="table" />
          </Link>
        </div>

        {isVisualizacao && (
          <div className={style.extraContainer}>
            <hr />
            <div className={`${style.icons} gap-2`}>
              <Button
                icon="log"
                noText
                onClick={() => setApenasHistorico((prev) => !prev)}
                aria-pressed={apenasHistorico}
                title={
                  apenasHistorico
                    ? "Mostrar todos os agendamentos"
                    : "Ver histórico"
                }
                className={`${style.option} ${apenasHistorico ? style.active : style.inactive}`}
              />
              <Button
                icon="filter"
                noText
                onClick={handleToggleFiltro}
                aria-pressed={filtroAberto || temFiltroStatus}
                title="Filtrar por status"
                className={`${style.option} ${filtroAberto || temFiltroStatus ? style.active : style.inactive}`}
              />
              <Button
                icon="search"
                noText
                onClick={handleToggleBusca}
                aria-pressed={buscaAberta}
                title="Pesquisar agendamentos"
                className={`${style.option} ${buscaAberta ? style.active : style.inactive}`}
              />
            </div>
          </div>
        )}
      </nav>

      {isVisualizacao && filtroAberto && (
        <div
          className={style.filterFloating}
          role="group"
          aria-label="Filtrar por status"
        >
          {OPCOES_STATUS.map((opcao) => {
            const ativo = statusFiltro === opcao.value;
            return (
              <button
                key={opcao.value}
                type="button"
                aria-pressed={ativo}
                onClick={() => handleSelecionarStatus(opcao.value)}
                className={`${style.filterChip} ${
                  opcao.className ? `${opcao.className}_bg` : ""
                } ${ativo ? style.filterChipActive : ""}`}
              >
                {opcao.label}
              </button>
            );
          })}
        </div>
      )}

      {isVisualizacao && buscaAberta && (
        <div className={style.searchFloating}>
          <Input
            label=""
            aria-label="Pesquisar agendamentos"
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setTermoBusca("");
                setBuscaAberta(false);
              }
            }}
            placeholder="Buscar por equipe ou agendamento..."
            className={style.searchInput}
            autoFocus
          />
        </div>
      )}
    </>
  );
}
