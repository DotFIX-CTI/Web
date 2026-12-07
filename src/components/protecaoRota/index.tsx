"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/context/authContext";
import Main from "@/utils/main";

const BYPASS_TEMP = true;

export default function ProtecaoRota({ children }: { children: ReactNode }) {
  const { autenticado, pronto } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!BYPASS_TEMP && pronto && !autenticado) {
      router.replace("/");
    }
  }, [pronto, autenticado, router]);

  if (!pronto || !autenticado) {
    // TEMP-TESTE: bypass local para inspecionar a tela de detalhe
    return <Main>{children}</Main>;
  }

  return <Main>{children}</Main>;
}
