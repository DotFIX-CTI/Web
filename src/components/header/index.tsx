"use client";

import Link from "next/link";
import Image from "next/image";
import Icon from "@/utils/icon";
import Logo from "@/utils/logo";
import AvatarIniciais from "@/utils/avatarIniciais";
import Button from "@/components/button";
import { useState } from "react";
import { useAuth } from "@/context/authContext";
import { useImagemApi } from "@/hooks/useImagemApi";
import { useNotificacoes } from "@/context/notificacoesContext";
import style from "./header.module.css";

export default function Header() {
  const { funcionario, logout, loading } = useAuth();
  const { pendentes } = useNotificacoes();

  const caminhoImagem = funcionario?.funcionarioID
    ? `Funcionario/imagem/${funcionario.funcionarioID}`
    : null;
  const imagem = useImagemApi(caminhoImagem);

  const [estado, setEstado] = useState({ caminho: imagem, falhou: false });
  if (estado.caminho !== imagem) {
    setEstado({ caminho: imagem, falhou: false });
  }

  const nomeExibido = funcionario?.nome || "Colaborador";
  const emailExibido = funcionario?.email || "";

  return (
    <header className={`${style.header}`}>
      <Link href="/dashboard" className={`${style.logo}`}>
        <Logo height={"60%"} color="var(--white)" />
      </Link>
      <div className={`${style.rightGroup} flex gap-6`}>
        <Link
          href="/reagendamento"
          className={style.notificacao}
          aria-label="Ver solicitações de reagendamento"
        >
          <Icon name="bell" size={26} />
          {pendentes > 0 && (
            <span className={style.badge}>
              {pendentes > 9 ? "9+" : pendentes}
            </span>
          )}
        </Link>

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
            <AvatarIniciais nome={nomeExibido} size={44} className="shrink-0" />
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
