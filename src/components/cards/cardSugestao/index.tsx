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
}: CardSugestaoProps) {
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
      {(data || hora) && (
        <div className="center between gap-2">
          {data && <h5>{data}</h5>}
          {hora && <h5>{hora}</h5>}
        </div>
      )}
      {nomeEquipe && <p className="self-end">{nomeEquipe}</p>}
      {motivoProximidade && <p className="self-end">{motivoProximidade}</p>}
      {distancia && <p className="self-end">{distancia}</p>}
    </article>
  );
}
