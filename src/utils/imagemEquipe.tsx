"use client";

import Image from "next/image";
import { useState } from "react";
import { IMAGEM_FALLBACK, resolverUrlImagem } from "@/api/imagem";
import { useImagemApi } from "@/hooks/useImagemApi";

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
    ? IMAGEM_FALLBACK
    : (carregada ?? resolverUrlImagem(imgUrl) ?? IMAGEM_FALLBACK);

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
