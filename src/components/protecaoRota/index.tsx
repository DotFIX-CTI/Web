"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/context/authContext";
import { EstadoCarregando } from "@/components/estado";
import Main from "@/utils/main";

export default function ProtecaoRota({ children }: { children: ReactNode }) {
  const { autenticado, pronto } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (pronto && !autenticado) {
      router.replace("/");
    }
  }, [pronto, autenticado, router]);

  if (!pronto || !autenticado) {
    return (
      <Main>
        <EstadoCarregando pagina mensagem="Verificando acesso..." />
      </Main>
    );
  }

  return <Main>{children}</Main>;
}
