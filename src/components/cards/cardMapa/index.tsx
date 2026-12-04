"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Icon from "@/utils/icon";
import { Equipe } from "@/api/equipe";
import { Agendamento } from "@/api/agendamento";
import { obterSede, SedeDaEmpresa } from "@/api/sede";
import {
  STATUS,
  resolverClasseStatusAgendamento,
  resolverClasseStatusEquipe,
} from "@/utils/status";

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

export default function CardMapa({ agendamento, equipe }: CardMapaProps) {
  const classeStatus = agendamento
    ? resolverClasseStatusAgendamento(agendamento)
    : equipe
      ? resolverClasseStatusEquipe(equipe)
      : STATUS.concluido;

  const tituloLocal = agendamento?.nomeServico ?? equipe?.nomeEquipe;
  const cliente = agendamento?.nomeCliente;
  const endereco =
    equipe?.enderecoAtual?.trim() || "Endereço não informado";

  const enderecoAgendamento = agendamento
    ? [
        [agendamento.logradouro, agendamento.numero]
          .filter(Boolean)
          .join(", "),
        agendamento.bairro,
        [agendamento.cidade, agendamento.estado].filter(Boolean).join(" - "),
        agendamento.cep,
      ]
        .filter(Boolean)
        .join(", ")
    : endereco;

  const latitude = Number(agendamento?.latitude ?? equipe?.latitude);
  const longitude = Number(agendamento?.longitude ?? equipe?.longitude);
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
  const enderecoExibido = usarSede
    ? enderecoSede
    : enderecoAgendamento || "Endereço não informado";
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
                <div className="flex gap-2">
                  <Icon name="mail" size={24} />
                  <Icon name="whatsapp" size={24} />
                </div>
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
