"use client";

import { useEffect, useState } from "react";
import { api } from "@/api/api";

const cache = new Map<string, string>();

export function useImagemApi(caminho: string | null) {
  const emCache = caminho ? (cache.get(caminho) ?? null) : null;
  const [carregada, setCarregada] = useState<{
    caminho: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!caminho || cache.has(caminho)) return;

    let ativo = true;
    let url: string | null = null;

    api
      .get<Blob>(caminho, {
        responseType: "blob",
        validateStatus: (status) =>
          (status >= 200 && status < 300) || status === 404,
      })
      .then((res) => {
        if (!ativo || res.status === 204 || res.status === 404) return;
        if (!res.data || res.data.size === 0) return;

        url = URL.createObjectURL(res.data);
        cache.set(caminho, url);
        setCarregada({ caminho, url });
      })
      .catch(() => undefined);

    return () => {
      ativo = false;
      if (url && !cache.has(caminho)) URL.revokeObjectURL(url);
    };
  }, [caminho]);

  if (emCache) return emCache;
  return carregada?.caminho === caminho ? carregada.url : null;
}
