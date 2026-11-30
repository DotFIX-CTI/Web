"use client";

import Image from "next/image";
import { api } from "@/api/api";
import { useEffect, useState } from "react";

const FALLBACK_AVATAR = "/img/user.png";
const blobUrlCache = new Map<number | string, string>();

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
  const [imgSrc, setImgSrc] = useState<string>(() => {
    if (!imgUrl) return FALLBACK_AVATAR;
    if (funcionarioID && blobUrlCache.has(funcionarioID)) {
      return blobUrlCache.get(funcionarioID)!;
    }
    return imgUrl;
  });

  useEffect(() => {
    // Se não há imgUrl (ex.: funcionário sem imagem no DTO), não chama a API
    if (!imgUrl || !funcionarioID) {
      setImgSrc(FALLBACK_AVATAR);
      return;
    }

    const cachedUrl = blobUrlCache.get(funcionarioID);
    if (cachedUrl) {
      setImgSrc(cachedUrl);
      return;
    }

    let ativa = true;
    let localObjectUrl: string | null = null;

    api
      .get<Blob>(`Funcionario/imagem/${funcionarioID}`, {
        responseType: "blob",
        validateStatus: (status) =>
          (status >= 200 && status < 300) || status === 404,
      })
      .then((res) => {
        if (!ativa) return;

        if (
          res.status === 204 ||
          res.status === 404 ||
          !res.data ||
          res.data.size === 0
        ) {
          setImgSrc(FALLBACK_AVATAR);
          return;
        }

        const url = URL.createObjectURL(res.data);
        localObjectUrl = url;
        blobUrlCache.set(funcionarioID, url);
        setImgSrc(url);
      })
      .catch(() => {
        if (!ativa) return;
        setImgSrc(FALLBACK_AVATAR);
      });

    return () => {
      ativa = false;
      if (localObjectUrl && !blobUrlCache.has(funcionarioID)) {
        URL.revokeObjectURL(localObjectUrl);
      }
    };
  }, [funcionarioID, imgUrl]);

  return (
    <Image
      src={imgSrc || FALLBACK_AVATAR}
      width={size}
      height={size}
      loading="eager"
      alt={`Foto de ${nome}`}
      className={`user ${className}`}
      style={{ width: size, height: size }}
      onError={() => setImgSrc(FALLBACK_AVATAR)}
      unoptimized
    />
  );
}
