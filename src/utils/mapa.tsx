"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  ZoomControl,
} from "react-leaflet";

interface CamadaTiles {
  url: string;
  attribution: string;
  maxZoom: number;
}

// Sem chave do MapTiler, usa o Esri (sem cadastro) para o mapa nunca ficar cinza.
const CHAVE_MAPTILER = (process.env.NEXT_PUBLIC_MAPTILER_KEY ?? "").trim();

const CAMADA_MAPTILER: CamadaTiles = {
  url: `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${CHAVE_MAPTILER}`,
  attribution:
    '&copy; <a href="https://www.maptiler.com/" target="_blank" rel="noreferrer">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  maxZoom: 20,
};

const CAMADA_ESRI: CamadaTiles = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  attribution:
    'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a>',
  maxZoom: 19,
};

const camadaTiles = CHAVE_MAPTILER ? CAMADA_MAPTILER : CAMADA_ESRI;

const corPorClasse: Record<string, string> = {
  concluido: "var(--success)",
  confirmado: "var(--success)",
  default: "var(--success)",
  pendente: "var(--warning)",
  atrasado: "var(--error)",
  cancelado: "var(--cancel)",
};

function criarIcone(cor: string): L.DivIcon {
  return L.divIcon({
    className: "",
    html: `<svg width="32" height="44" viewBox="0 0 32 44" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 1C7.716 1 1 7.716 1 16c0 10.75 15 27 15 27s15-16.25 15-27C31 7.716 24.284 1 16 1Z" fill="${cor}" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="16" cy="16" r="5.5" fill="#FFFFFF"/>
    </svg>`,
    iconSize: [32, 44],
    iconAnchor: [16, 44],
    popupAnchor: [0, -40],
  });
}

interface MapaProps {
  latitude?: number;
  longitude?: number;
  tituloPopup?: string;
  classeStatus?: string;
}

export default function Mapa({
  latitude = -23.68395,
  longitude = -46.61802,
  tituloPopup = "Local do Agendamento",
  classeStatus = "concluido",
}: MapaProps) {
  const position: [number, number] = [latitude, longitude];
  const corDestaque = corPorClasse[classeStatus] || "var(--foreground)";

  return (
    <div
      style={{
        position: "relative",
        height: "100%",
        minHeight: 320,
        width: "100%",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `linear-gradient(to bottom, color-mix(in srgb, ${corDestaque} 50%, transparent 100%) 0%, transparent 15%)`,
          zIndex: 100,
          pointerEvents: "none",
        }}
      />

      <MapContainer
        key={`${latitude}-${longitude}`}
        center={position}
        zoom={15}
        scrollWheelZoom={false}
        zoomControl={false}
        maxZoom={camadaTiles.maxZoom}
        style={{
          height: "100%",
          minHeight: 320,
          width: "100%",
        }}
      >
        {/* MapTiler (estilo Google) com fallback Esri quando não há chave */}
        <TileLayer
          attribution={camadaTiles.attribution}
          url={camadaTiles.url}
          maxZoom={camadaTiles.maxZoom}
        />
        <ZoomControl position="bottomright" />
        <Marker position={position} icon={criarIcone(corDestaque)}>
          <Popup>{tituloPopup}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
