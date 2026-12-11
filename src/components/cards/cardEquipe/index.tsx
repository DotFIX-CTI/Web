"use client";

import Link from "next/link";
import Icon from "@/utils/icon";
import ImagemEquipe from "@/utils/imagemEquipe";
import ImagemFuncionario from "@/utils/imagemFuncionario";
import { Equipe } from "@/api/equipe";
import { useEffect, useMemo, useState } from "react";
import { obterLocalAtualEquipe } from "@/utils/localEquipe";
import { resolverClasseStatusEquipe } from "@/utils/status";
import {
  Agendamento,
  listarAgendamentosPorEquipe,
} from "@/api/agendamento";
import style from "./card.module.css";

interface CardEquipeProps {
  equipe: Equipe;
  agendamentos?: Agendamento[];
}

export default function CardEquipe({ equipe, agendamentos }: CardEquipeProps) {
  const classeStatus = resolverClasseStatusEquipe(equipe);
  const funcionarios = equipe.funcionarios ?? [];
  const [agendamentosCarregados, setAgendamentosCarregados] = useState<
    Agendamento[]
  >([]);

  useEffect(() => {
    if (agendamentos) return;

    let cancelado = false;

    listarAgendamentosPorEquipe(equipe.equipeID)
      .then((lista) => {
        if (cancelado) return;
        setAgendamentosCarregados(Array.isArray(lista) ? lista : []);
      })
      .catch(() => {
        if (cancelado) return;
        setAgendamentosCarregados([]);
      });

    return () => {
      cancelado = true;
    };
  }, [equipe.equipeID, agendamentos]);

  const agendamentosEquipe = useMemo(
    () =>
      (agendamentos ?? agendamentosCarregados).filter(
        (agendamento) => agendamento.equipe?.equipeID === equipe.equipeID,
      ),
    [agendamentos, agendamentosCarregados, equipe.equipeID],
  );

  const enderecoAtual = useMemo(
    () => obterLocalAtualEquipe(equipe, agendamentosEquipe),
    [equipe, agendamentosEquipe],
  );

  return (
    <article className={`card between gap-4 ${classeStatus} ${style.card}`}>
      <h2 className={style.titulo}>{equipe.nomeEquipe}</h2>

      <div className="flex_c gap-4">
        {funcionarios.map((funcionario) => (
          <div key={funcionario.funcionarioID} className="flex gap-2">
            <ImagemFuncionario
              funcionarioID={funcionario.funcionarioID}
              imgUrl={funcionario.imgUrl}
              nome={funcionario.nome}
            />
            <div className="flex_c">
              <div className="center gap-1">
                <h5>{funcionario.nome}</h5>
                <Link
                  href={`/adicionarFuncionario?id=${funcionario.funcionarioID}`}
                  className={`center ${classeStatus}_icon`}
                >
                  <Icon name="edit" size={16} />
                </Link>
              </div>
              <p>{funcionario.email}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="center gap-1">
        <Icon name="local" size={20} />
        {enderecoAtual}
      </p>

      <div className={`flex_c gap-2 ${style.action} ${classeStatus}_bg`}>
        <Link
          href={`/adicionarEquipe?id=${equipe.equipeID}`}
          className={style.link_icon}
        >
          <Icon name="edit" size={24} />
        </Link>
        <Link
          href={`/detalheEquipe/${equipe.equipeID}`}
          className={style.link_icon}
        >
          <Icon name="description" size={24} />
        </Link>
      </div>

      <ImagemEquipe
        equipeID={equipe.equipeID}
        imgUrl={equipe.imgUrl}
        nomeEquipe={equipe.nomeEquipe}
        fill
        className={style.imagem}
      />
    </article>
  );
}
