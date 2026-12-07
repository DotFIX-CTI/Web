"use client";

import Image from "next/image";
import { useState } from "react";
import { useImagemApi } from "@/hooks/useImagemApi";
import { IMAGEM_FALLBACK, resolverUrlImagem } from "@/api/imagem";

interface ImagemFuncionarioProps {
  funcionarioID?: number | string | null;
  imgUrl?: string | null;
  nome: string;
  size?: number;
  className?: string;
}

export default function ImagemFuncionario({
  funcionarioID,
  imgUrl,
  nome,
  size = 32,
  className = "",
}: ImagemFuncionarioProps) {
  const temImagem = Boolean(imgUrl) && Boolean(funcionarioID);
  const caminho = temImagem ? `Funcionario/imagem/${funcionarioID}` : null;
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
      width={size}
      height={size}
      loading="eager"
      alt={`Foto de ${nome}`}
      className={`user ${className}`}
      style={{ width: size, height: size }}
      onError={() => setEstado({ caminho, comErro: true })}
      unoptimized
    />
  );
}
