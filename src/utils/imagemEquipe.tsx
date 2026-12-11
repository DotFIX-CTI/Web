"use client";

import Image from "next/image";
import { useState } from "react";
import { useImagemApi } from "@/hooks/useImagemApi";
import { resolverUrlImagem } from "@/api/imagem";
import AvatarIniciais from "@/utils/avatarIniciais";

interface ImagemEquipeProps {
  equipeID?: number | string | null;
  imgUrl?: string | null;
  nomeEquipe: string;
  className?: string;
  fill?: boolean;
  sizes?: string;
}

export default function ImagemEquipe({
  equipeID,
  imgUrl,
  nomeEquipe,
  className,
  fill = false,
  sizes,
}: ImagemEquipeProps) {
  const temImagem = Boolean(imgUrl) && Boolean(equipeID);
  const caminho = temImagem ? `Equipe/imagem/${equipeID}` : null;
  const carregada = useImagemApi(caminho);

  const [estado, setEstado] = useState({ caminho, comErro: false });
  if (estado.caminho !== caminho) {
    setEstado({ caminho, comErro: false });
  }

  const src = estado.comErro
    ? null
    : (carregada ?? resolverUrlImagem(imgUrl));

  if (!src) {
    return (
      <AvatarIniciais
        nome={nomeEquipe}
        fill={fill}
        className={className ?? ""}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={`Imagem da equipe ${nomeEquipe}`}
      className={className}
      fill={fill}
      sizes={sizes}
      onError={() => setEstado({ caminho, comErro: true })}
      unoptimized
    />
  );
}
