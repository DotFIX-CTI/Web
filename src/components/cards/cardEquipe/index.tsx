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
    <article className={`card ${classeStatus} ${style.card}`}>
      <div className={style.cabecalho}>
        <h2 className={style.titulo}>{equipe.nomeEquipe}</h2>
        <div className={`${style.action} ${classeStatus}_bg`}>
          <Link
            href={`/adicionarEquipe?id=${equipe.equipeID}`}
            className={style.link_icon}
            aria-label={`Editar equipe ${equipe.nomeEquipe}`}
          >
            <Icon name="edit" size={24} />
          </Link>
          <Link
            href={`/detalheEquipe/${equipe.equipeID}`}
            className={style.link_icon}
            aria-label={`Ver detalhes da equipe ${equipe.nomeEquipe}`}
          >
            <Icon name="description" size={24} />
          </Link>
        </div>
      </div>

      <div className={style.funcionarios}>
        {funcionarios.map((funcionario) => (
          <div key={funcionario.funcionarioID} className={style.funcionario}>
            <ImagemFuncionario
              funcionarioID={funcionario.funcionarioID}
              imgUrl={funcionario.imgUrl}
              nome={funcionario.nome}
            />
            <div className={style.dadosFuncionario}>
              <div className={style.nomeFuncionario}>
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

      <p className={style.endereco}>
        <Icon name="local" size={20} />
        <span>{enderecoAtual}</span>
      </p>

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
