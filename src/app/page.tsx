"use client";

import Logo from "@/utils/logo";
import Main from "@/utils/main";
import Loader from "@/utils/loader";
import Input from "@/components/input";
import Button from "@/components/button";
import { useAuth } from "@/context/authContext";
import { useRecuperacaoSenha } from "@/hooks/useRecuperacaoSenha";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toastErro } from "@/utils/toast";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

function LoginConteudo() {
  // Navegação das telas
  // 0 = Tela de Login | 1 = Enviar Email | 2 = Inserir Código | 3 = Nova Senha
  const [step, setStep] = useState(0);
  const setaFrente = () => setStep((prev) => Math.min(prev + 1, 3));
  const setaTras = () => setStep((prev) => Math.max(prev - 1, 0));

  // LOGIN
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const { login, loginComGoogle, loading, erro, pronto, autenticado } =
    useAuth();
  const router = useRouter();

  useEffect(() => {
    if (pronto && autenticado) {
      router.replace("/dashboard");
    }
  }, [pronto, autenticado, router]);

  // RECUPERAÇÃO DE SENHA
  const recuperacao = useRecuperacaoSenha();

  function voltar() {
    recuperacao.limparErro();
    setaTras();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await login(email, senha);
  }

  async function handleEnviarCodigo(e: FormEvent) {
    e.preventDefault();

    if (await recuperacao.enviarCodigo()) {
      setaFrente();
    }
  }

  function handleValidarCodigo(e: FormEvent) {
    e.preventDefault();

    if (recuperacao.validarCodigo()) {
      setaFrente();
    }
  }

  async function handleRedefinirSenha(e: FormEvent) {
    e.preventDefault();

    if (await recuperacao.redefinir()) {
      setSenha("");
      setStep(0);
    }
  }

  return (
    <Main row>
      <Logo height={100} color="var(--logo)" className="logo" />
      <section
        className="center_c gap-8 relative z-1"
        style={{ width: "min(480px, 100%)" }}
      >
        {/* Mantidos montados para não reinicializar o Google Identity Services
            (o GoogleLogin desmontaria e chamaria initialize() de novo a cada
            troca de etapa). */}
        <div
          className="center_c"
          style={{ display: step === 0 ? undefined : "none" }}
        >
          <h2>Acesse sua conta</h2>
          <p>Entre com suas credenciais corporativas</p>
        </div>

        {/* Etapa 0: Tela de Login */}
        <article
          className="card_login gap-2"
          style={{ display: step === 0 ? undefined : "none" }}
        >
            {erro && <div className="error_mensagem">{erro}</div>}
            <form onSubmit={handleSubmit} className="flex_c gap-4">
              <div className="flex_c gap-2">
                <Input
                  icon="email"
                  label="E-mail"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="email@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <div className="flex_c gap-1">
                  <Input
                    icon="password"
                    label="Senha"
                    placeholder="*******"
                    password
                    autoComplete="current-password"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      recuperacao.limparErro();
                      setStep(1);
                    }}
                    className="small_txt self-end cursor-pointer mt-1"
                    style={{
                      color: "var(--input-icon)",
                      textDecoration: "underline",
                      fontWeight: 600,
                    }}
                  >
                    Esqueci minha senha
                  </button>
                </div>
              </div>
              <Button icon="login" type="submit" fullWidth loading={loading}>
                {loading ? "Entrando..." : "Acessar"}
              </Button>
            </form>

            {GOOGLE_CLIENT_ID && (
              <div className="flex_c gap-2">
                <div
                  className="center gap-3 "
                  style={{ color: "var(--input-icon)" }}
                >
                  <hr />
                  <span className="small_txt">ou</span>
                  <hr />
                </div>

                <div
                  className="center_c"
                  style={
                    loading
                      ? { pointerEvents: "none", opacity: 0.6 }
                      : undefined
                  }
                >
                  <GoogleLogin
                    onSuccess={(resposta) => {
                      if (resposta.credential) {
                        void loginComGoogle(resposta.credential);
                      }
                    }}
                    onError={() =>
                      toastErro("Não foi possível concluir o login com Google.")
                    }
                    text="continue_with"
                    shape="pill"
                    theme="outline"
                  />
                </div>
              </div>
            )}
          </article>

        {/* Etapa 1: Inserir Email para Recuperação */}
        {step === 1 && (
          <article className="card_login gap-4 animate-fade-in flex_c">
            <div>
              <h2>Esqueci minha senha</h2>
              <p>
                Informe seu email corporativo para receber um código de
                recuperação
              </p>
            </div>
            {recuperacao.erro && (
              <div className="error_mensagem">{recuperacao.erro}</div>
            )}
            <form
              onSubmit={handleEnviarCodigo}
              className="flex_c gap-4"
              style={{ width: "100%" }}
            >
              <Input
                icon="email"
                type="email"
                maxLength={150}
                placeholder="email@gmail.com"
                label="Email do Colaborador"
                value={recuperacao.email}
                onChange={(e) => recuperacao.setEmail(e.target.value)}
              />
              <Button
                icon="send"
                type="submit"
                fullWidth
                loading={recuperacao.loading}
              >
                Enviar código
              </Button>
            </form>
          </article>
        )}

        {/* Etapa 2: Inserir Código */}
        {step === 2 && (
          <article className="card_login gap-4 animate-fade-in flex_c">
            <div>
              <h2>Insira o código de recuperação recebido</h2>

              <p>
                O envio pode demorar até dois minutos, verifique a caixa de spam
                caso não tenha recebido
              </p>
            </div>
            {recuperacao.erro && (
              <div className="error_mensagem">{recuperacao.erro}</div>
            )}
            <form
              onSubmit={handleValidarCodigo}
              className="flex_c gap-4"
              style={{ width: "100%" }}
            >
              <Input
                label="Código"
                code
                onCodeChange={recuperacao.setCodigo}
              />
              <Button icon="send" type="submit" fullWidth>
                Validar código
              </Button>
            </form>
          </article>
        )}

        {/* Etapa 3: Criar Nova Senha */}
        {step === 3 && (
          <article className="card_login gap-4 animate-fade-in flex_c">
            <div>
              <h2>Crie sua nova senha</h2>

              <p>Sua senha deve ter entre 6 e 32 caracteres</p>
            </div>
            {recuperacao.erro && (
              <div className="error_mensagem">{recuperacao.erro}</div>
            )}
            <form
              onSubmit={handleRedefinirSenha}
              className="flex_c gap-4"
              style={{ width: "100%" }}
            >
              <Input
                label="Nova Senha"
                placeholder="*******"
                icon="password"
                password
                maxLength={32}
                value={recuperacao.novaSenha}
                onChange={(e) => recuperacao.setNovaSenha(e.target.value)}
              />
              <Input
                label="Confirmar Senha"
                placeholder="*******"
                icon="password"
                password
                maxLength={32}
                value={recuperacao.confirmarSenha}
                onChange={(e) => recuperacao.setConfirmarSenha(e.target.value)}
              />
              <Button
                icon="save"
                type="submit"
                fullWidth
                loading={recuperacao.loading}
              >
                Confirmar Nova Senha
              </Button>
            </form>
          </article>
        )}

        {step > 0 && (
          <Button
            icon="logout"
            variant="secondary"
            onClick={voltar}
            className="self-start"
          >
            Voltar
          </Button>
        )}
      </section>

      <Loader className="login_anim" />
    </Main>
  );
}

export default function Login() {
  if (!GOOGLE_CLIENT_ID) {
    return <LoginConteudo />;
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID} locale="pt-BR">
      <LoginConteudo />
    </GoogleOAuthProvider>
  );
}
