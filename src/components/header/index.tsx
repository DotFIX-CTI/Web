"use client";

import Link from "next/link";
import Image from "next/image";
import Icon from "@/utils/icon";
import Logo from "@/utils/logo";
import Button from "@/components/button";
import { useAuth } from "@/hooks/useAuth";
import { useImagemApi } from "@/hooks/useImagemApi";
import { useState, useSyncExternalStore } from "react";
import style from "./header.module.css";

const emptySubscribe = () => () => {};

function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export default function Header() {
  const { funcionario, logout, loading } = useAuth();
  const mounted = useMounted();

  const caminhoImagem = funcionario?.funcionarioID
    ? `Funcionario/imagem/${funcionario.funcionarioID}`
    : null;
  const imagem = useImagemApi(caminhoImagem);

  const [estado, setEstado] = useState({ caminho: imagem, falhou: false });
  if (estado.caminho !== imagem) {
    setEstado({ caminho: imagem, falhou: false });
  }

  const nomeExibido =
    mounted && funcionario?.nome ? funcionario.nome : "Carregando...";
  const emailExibido =
    mounted && funcionario?.email ? funcionario.email : "carregando@email.com";

  return (
    <header className={`${style.header}`}>
      <Link href="/dashboard" className={`${style.logo}`}>
        <Logo height={"60%"} color="var(--white)" />
      </Link>
      <div className={style.rightGroup}>
        <div className={style.userInfo}>
          {imagem && !estado.falhou ? (
            <Image
              src={imagem}
              alt={funcionario?.nome || "Avatar do funcionário"}
              width={44}
              height={44}
              unoptimized
              onError={() => setEstado({ caminho: imagem, falhou: true })}
              className="user shrink-0"
            />
          ) : (
            <Icon name="user" size={32} />
          )}
          <div className={style.userText}>
            <h4 className={style.user}>{nomeExibido}</h4>
            <p className={style.email}>{emailExibido}</p>
          </div>
        </div>

        <Button
          variant="logout"
          icon="logout"
          onClick={logout}
          loading={loading}
        >
          Sair
        </Button>
      </div>
    </header>
  );
}
