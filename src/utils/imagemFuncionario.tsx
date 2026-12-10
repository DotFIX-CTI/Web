"use client";

import Image from "next/image";
import { useState } from "react";
import { useImagemApi } from "@/hooks/useImagemApi";
import { resolverUrlImagem } from "@/api/imagem";
import AvatarIniciais from "@/utils/avatarIniciais";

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
    ? null
    : (carregada ?? resolverUrlImagem(imgUrl));

  if (!src) {
    return <AvatarIniciais nome={nome} size={size} className={className} />;
  }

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
