"use client";

import Main from "@/utils/main";
import Button from "@/components/button";
import Pesquisa from "@/components/pesquisa";
import CardEquipe from "@/components/cards/cardEquipe";
import { useEquipes } from "@/hooks/useEquipes";
import { useRef, useState, useMemo } from "react";
import { OPCOES_STATUS_EQUIPE } from "@/utils/status";
import { normalizarTexto } from "@/utils/formatarTexto";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { EstadoCarregando, EstadoErro } from "@/components/estado";
import style from "./equipe.module.css";

export default function Equipes() {
  const { carregando, equipes = [], erro, recarregar } = useEquipes();
  const { agendamentos, erro: erroAgendamentos } = useAgendamentos();
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const [statusSelecionado, setStatusSelecionado] = useState<string>("TODOS");

  const scrollRef = useRef<HTMLElement>(null);

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (window.innerWidth <= 1200) return;

    if (
      scrollRef.current &&
      scrollRef.current.scrollHeight <= scrollRef.current.clientHeight
    ) {
      e.preventDefault();
      scrollRef.current.scrollLeft += e.deltaY;
    }
  };

  const equipesFiltradas = useMemo(() => {
    if (!Array.isArray(equipes)) return [];

    const termo = normalizarTexto(termoPesquisa);

    return equipes.filter((eq) => {
      if (!eq) return false;

      if (statusSelecionado !== "TODOS") {
        const statusId = String(eq.statusEquipe?.statusEquipeID ?? "");
        const nomeStatus = normalizarTexto(eq.statusEquipe?.nomeStatus ?? "");

        const bateStatus =
          statusId === statusSelecionado ||
          (statusSelecionado === "1" && nomeStatus === "livre") ||
          (statusSelecionado === "2" && nomeStatus === "ocupado");

        if (!bateStatus) return false;
      }

      if (!termo) return true;

      const nomeEquipe = normalizarTexto(eq.nomeEquipe || "");
      const bateFuncionario = (eq.funcionarios ?? []).some((func) =>
        normalizarTexto(func?.nome || "").includes(termo),
      );

      return nomeEquipe.includes(termo) || bateFuncionario;
    });
  }, [equipes, termoPesquisa, statusSelecionado]);

  return (
    <Main className={`${style.container}`}>
      <div className={`center between gap-12 ${style.info}`}>
        <h1>Equipes do Sistema</h1>
        <div className={`center gap-4 ${style.filtro}`}>
          <Pesquisa
            value={termoPesquisa}
            onChange={(e) => setTermoPesquisa(e.target.value)}
            placeholder="Pesquisar equipes ou funcionários..."
            opcoesStatus={OPCOES_STATUS_EQUIPE}
            statusSelecionado={statusSelecionado}
            onChangeStatus={setStatusSelecionado}
            iconOption
          />
          <div className="flex gap-2">
            <Button icon="add" link="/adicionarEquipe">
              Equipe
            </Button>
            <Button icon="add" link="/adicionarFuncionario">
              Funcionário
            </Button>
          </div>
        </div>
      </div>
      {carregando ? (
        <EstadoCarregando pagina mensagem="Carregando equipes..." />
      ) : erro ? (
        <EstadoErro mensagem={erro} aoTentarNovamente={recarregar} />
      ) : (
        <aside
          className={`${style.grid_equipe} gap-6`}
          ref={scrollRef}
          onWheel={handleWheel}
        >
          {equipesFiltradas.length === 0 ? (
            <p className="p-4">Nenhuma equipe encontrada.</p>
          ) : (
            equipesFiltradas.map((item) => (
              <CardEquipe
                key={item.equipeID}
                equipe={item}
                agendamentos={erroAgendamentos ? undefined : agendamentos}
              />
            ))
          )}
        </aside>
      )}
    </Main>
  );
}
