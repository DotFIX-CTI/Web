"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import Icon from "@/utils/icon";
import { Equipe } from "@/api/equipe";
import {
  Agendamento,
  listarAgendamentosPorEquipe,
} from "@/api/agendamento";
import { obterSede, SedeDaEmpresa } from "@/api/sede";
import {
  obterAgendamentoEmAtendimento,
  obterProximoAgendamento,
} from "@/utils/localEquipe";
import {
  STATUS,
  resolverClasseStatusAgendamento,
  resolverClasseStatusEquipe,
} from "@/utils/status";
import { montarLinkEmail, montarLinkWhatsapp } from "@/utils/contato";

const MapaDinamico = dynamic(() => import("@/utils/mapa"), {
  ssr: false,
  loading: () => (
    <div className="center_c" style={{ height: "100%", minHeight: 320 }}>
      Carregando mapa...
    </div>
  ),
});

interface CardMapaProps {
  agendamento?: Agendamento;
  equipe?: Equipe;
}

function montarEnderecoCompleto(agendamento: Agendamento): string {
  return [
    [agendamento.logradouro, agendamento.numero]
      .filter(Boolean)
      .join(", "),
    agendamento.bairro,
    [agendamento.cidade, agendamento.estado].filter(Boolean).join(" - "),
    agendamento.cep,
  ]
    .filter(Boolean)
    .join(", ");
}

export default function CardMapa({ agendamento, equipe }: CardMapaProps) {
  const classeStatus = agendamento
    ? resolverClasseStatusAgendamento(agendamento)
    : equipe
      ? resolverClasseStatusEquipe(equipe)
      : STATUS.concluido;

  const tituloLocal = agendamento?.nomeServico ?? equipe?.nomeEquipe;
  const cliente = agendamento?.nomeCliente;

  const equipeId = equipe?.equipeID;
  const [agendamentosEquipe, setAgendamentosEquipe] = useState<Agendamento[]>(
    [],
  );

  useEffect(() => {
    if (agendamento || equipeId == null) return;

    let cancelado = false;

    listarAgendamentosPorEquipe(equipeId)
      .then((lista) => {
        if (cancelado) return;
        setAgendamentosEquipe(Array.isArray(lista) ? lista : []);
      })
      .catch(() => {
        if (cancelado) return;
        setAgendamentosEquipe([]);
      });

    return () => {
      cancelado = true;
    };
  }, [agendamento, equipeId]);

  // Sem local puxado para a equipe, usa o atendimento em andamento hoje ou
  // o próximo agendamento que ela vai atender.
  const agendamentoDaEquipe = useMemo(() => {
    if (agendamento || equipeId == null) return null;

    return (
      obterAgendamentoEmAtendimento(agendamentosEquipe) ??
      obterProximoAgendamento(agendamentosEquipe)
    );
  }, [agendamento, equipeId, agendamentosEquipe]);

  const local = agendamento ?? agendamentoDaEquipe;
  const linkEmail = montarLinkEmail(local?.emailCliente);
  const linkWhatsapp = montarLinkWhatsapp(
    local?.telefoneCliente,
    local?.nomeCliente,
  );
  const enderecoEquipe = equipe?.enderecoAtual?.trim() ?? "";
  const endereco =
    (local ? montarEnderecoCompleto(local) : "") ||
    enderecoEquipe ||
    "Endereço não informado";

  const latitude = Number(local?.latitude ?? equipe?.latitude);
  const longitude = Number(local?.longitude ?? equipe?.longitude);
  const temCoordenadas =
    Number.isFinite(latitude) &&
    latitude !== 0 &&
    Number.isFinite(longitude) &&
    longitude !== 0;

  const [sede, setSede] = useState<SedeDaEmpresa | null>(null);
  const buscarSede = !agendamento && !temCoordenadas;

  useEffect(() => {
    if (!buscarSede) return;

    let ativo = true;
    obterSede()
      .then((resultado) => {
        if (ativo) setSede(resultado);
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [buscarSede]);

  const latitudeSede = Number(sede?.latitude);
  const longitudeSede = Number(sede?.longitude);
  const usarSede =
    buscarSede &&
    Number.isFinite(latitudeSede) &&
    latitudeSede !== 0 &&
    Number.isFinite(longitudeSede) &&
    longitudeSede !== 0;

  const enderecoSede = usarSede
    ? [
        [sede?.logradouro, sede?.numero].filter(Boolean).join(", "),
        sede?.bairro,
        [sede?.cidade, sede?.estado].filter(Boolean).join(" - "),
        sede?.cep,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  const latitudeExibida = usarSede ? latitudeSede : latitude;
  const longitudeExibida = usarSede ? longitudeSede : longitude;
  const enderecoExibido = usarSede ? enderecoSede : endereco;
  const tituloExibido = usarSede
    ? `${tituloLocal ?? "Equipe"} · Sede`
    : (tituloLocal ?? "Localização");

  return (
    <article className="card_mapa">
      <div className={`flex_c gap-2 ${classeStatus}_bg`} style={{ padding: 20 }}>
        {(tituloLocal || cliente) && (
          <div className="flex flex-wrap between gap-2">
            {tituloLocal && <h2>{tituloLocal}</h2>}
            {cliente && (
              <div className="center gap-4">
                <div className="center gap-1">
                  <Icon name="user" size={24} />
                  <h4>{cliente}</h4>
                </div>
                {(linkEmail || linkWhatsapp) && (
                  <div className="flex gap-2">
                    {linkEmail && (
                      <a
                        href={linkEmail}
                        aria-label={`Enviar e-mail para ${cliente}`}
                        title="Enviar e-mail"
                        style={{ display: "inline-flex" }}
                      >
                        <Icon name="mail" size={24} />
                      </a>
                    )}
                    {linkWhatsapp && (
                      <a
                        href={linkWhatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Conversar com ${cliente} no WhatsApp`}
                        title="Conversar no WhatsApp"
                        style={{ display: "inline-flex" }}
                      >
                        <Icon name="whatsapp" size={24} />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="center gap-1 smooth_info">
          <Icon name="local" size={20} />
          <p>{enderecoExibido}</p>
        </div>
      </div>

      {temCoordenadas || usarSede ? (
        <MapaDinamico
          latitude={latitudeExibida}
          longitude={longitudeExibida}
          tituloPopup={tituloExibido}
          classeStatus={classeStatus}
        />
      ) : (
        <div className="center_c" style={{ height: "100%", minHeight: 320 }}>
          <p>
            {buscarSede && !sede
              ? "Carregando localização da sede..."
              : "Localização não informada."}
          </p>
        </div>
      )}
    </article>
  );
}
