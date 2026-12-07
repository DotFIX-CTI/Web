"use client";

import { useEffect } from "react";
import Main from "@/utils/main";
import Button from "@/components/button";
import { EstadoErro } from "@/components/estado";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Main responsive>
      <section className="center_c gap-4">
        <h1>Algo deu errado</h1>
        <EstadoErro
          mensagem={error.message || "Ocorreu um erro inesperado."}
          aoTentarNovamente={reset}
        />
        <Button icon="home" link="/dashboard" variant="secondary">
          Ir para o início
        </Button>
      </section>
    </Main>
  );
}
