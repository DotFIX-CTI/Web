"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/context/authContext";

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
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Verificando acesso...
      </div>
    );
  }

  return <>{children}</>;
}
