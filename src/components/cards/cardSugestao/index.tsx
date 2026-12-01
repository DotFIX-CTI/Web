import { formatarData, formatarHora } from "@/utils/formatarData";

interface CardSugestaoProps {
  dataHoraSugerida?: string;
  nomeEquipe?: string;
  motivoProximidade?: string;
  distanciaKm?: number;
  ativo?: boolean;
  onClick?: () => void;
}

export default function CardSugestao({
  dataHoraSugerida,
  nomeEquipe,
  motivoProximidade,
  distanciaKm,
  ativo,
  onClick,
}: CardSugestaoProps = {}) {
  const data = dataHoraSugerida ? formatarData(dataHoraSugerida) : "";
  const hora = dataHoraSugerida ? formatarHora(dataHoraSugerida) : "";
  const distancia =
    typeof distanciaKm === "number"
      ? `${distanciaKm.toFixed(2).replace(".", ",")} km`
      : "";

  return (
    <article
      onClick={onClick}
      className={`card_small between concluido ${
        onClick ? "cursor-pointer hover:opacity-90 transition-all" : ""
      } ${ativo ? "ring-2 ring-[var(--primary)] shadow-md" : ""}`}
    >
      <div className="center between">
        <h5>{data || "01/03/2026"}</h5>
        <h5>{hora || "15:00"}</h5>
      </div>
      <p className="self-end">{nomeEquipe || "Equipe de Redes"}</p>
      {motivoProximidade && <p className="self-end">{motivoProximidade}</p>}
      {distancia && <p className="self-end">{distancia}</p>}
    </article>
  );
}
