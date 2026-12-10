"use client";

import Main from "@/utils/main";
import Input from "@/components/input";
import Button from "@/components/button";
import Select from "@/components/select";
import Pesquisa from "@/components/pesquisa";
import InputImage from "@/components/inputImage";
import ImagemFuncionario from "@/utils/imagemFuncionario";
import { useEquipe } from "@/hooks/useEquipe";
import { useEquipes } from "@/hooks/useEquipes";
import { useState, useMemo, Suspense } from "react";
import { CriarEquipeDTO, Equipe } from "@/api/equipe";
import { useFuncionarios } from "@/hooks/useFuncionarios";
import { obterUrlImagem } from "@/api/funcionario";
import { useSearchParams, useRouter } from "next/navigation";
import { EstadoCarregando, EstadoErro } from "@/components/estado";
import { toastErro, toastInfo, toastSucesso } from "@/utils/toast";

interface FormularioEquipeProps {
  idEdicao?: number;
  equipe?: Equipe | null;
}

function FormularioEquipe({ idEdicao, equipe }: FormularioEquipeProps) {
  const router = useRouter();

  const [nomeEquipe, setNomeEquipe] = useState(() => equipe?.nomeEquipe ?? "");
  const [funcionario1Id, setFuncionario1Id] = useState(() =>
    equipe?.funcionarios?.[0]
      ? String(equipe.funcionarios[0].funcionarioID)
      : "",
  );
  const [funcionario2Id, setFuncionario2Id] = useState(() =>
    equipe?.funcionarios?.[1]
      ? String(equipe.funcionarios[1].funcionarioID)
      : "",
  );
  const [termoPesquisa, setTermoPesquisa] = useState("");

  const { criar, atualizar, remover, salvando } = useEquipes();
  const {
    funcionarios,
    carregando: carregandoFuncionarios,
    erro: erroFuncionarios,
    recarregar: recarregarFuncionarios,
  } = useFuncionarios();

  const [imagemArquivo, setImagemArquivo] = useState<File | null>(null);
  const [imagemValor, setImagemValor] = useState<File | string | null>(
    () => equipe?.imgUrl ?? null,
  );
  const [imagemRemovida, setImagemRemovida] = useState(false);

  const funcionariosDisponiveis = useMemo(() => {
    const mapa = new Map<number, (typeof funcionarios)[number]>();

    // Garante que os membros atuais da equipe estejam imediatamente disponíveis
    equipe?.funcionarios?.forEach((f) => {
      if (f.funcionarioID) {
        mapa.set(f.funcionarioID, f);
      }
    });

    const idsDaEquipeAtual = new Set<number>(
      equipe?.funcionarios?.map((f) => f.funcionarioID) ?? [],
    );

    funcionarios.forEach((f) => {
      const equipeDoFuncionario = f.equipeID ?? f.equipe?.equipeID ?? null;

      // Em edição, mantém os membros que já fazem parte da equipe atual
      if (idEdicao && equipeDoFuncionario === idEdicao) {
        mapa.set(f.funcionarioID, f);
        return;
      }
      if (idsDaEquipeAtual.has(f.funcionarioID)) {
        mapa.set(f.funcionarioID, f);
        return;
      }

      // Caso contrário, só quem não possui equipe
      if (equipeDoFuncionario == null) {
        mapa.set(f.funcionarioID, f);
      }
    });

    return Array.from(mapa.values());
  }, [funcionarios, equipe, idEdicao]);

  const opcoesFuncionarios = useMemo(
    () =>
      funcionariosDisponiveis.map((f) => ({
        label: f.nome,
        value: String(f.funcionarioID),
        imagem: obterUrlImagem(f.imgUrl, f.funcionarioID),
      })),
    [funcionariosDisponiveis],
  );

  const funcionario1 = useMemo(
    () =>
      funcionariosDisponiveis.find(
        (f) => String(f.funcionarioID) === funcionario1Id,
      ) ??
      equipe?.funcionarios?.find(
        (f) => String(f.funcionarioID) === funcionario1Id,
      ),
    [funcionariosDisponiveis, funcionario1Id, equipe],
  );

  const funcionario2 = useMemo(
    () =>
      funcionariosDisponiveis.find(
        (f) => String(f.funcionarioID) === funcionario2Id,
      ) ??
      equipe?.funcionarios?.find(
        (f) => String(f.funcionarioID) === funcionario2Id,
      ),
    [funcionariosDisponiveis, funcionario2Id, equipe],
  );

  const funcionariosFiltrados = useMemo(() => {
    const termo = termoPesquisa.toLowerCase();
    if (!termo) return funcionariosDisponiveis;

    return funcionariosDisponiveis.filter(
      (f) =>
        f.nome.toLowerCase().includes(termo) ||
        f.email.toLowerCase().includes(termo),
    );
  }, [funcionariosDisponiveis, termoPesquisa]);

  const handleSalvar = async () => {
    if (salvando) return;

    if (!nomeEquipe) {
      toastErro("Por favor, informe o nome da equipe.");
      return;
    }

    if (!funcionario1 || !funcionario2) {
      toastErro("Selecione os 2 funcionários da equipe.");
      return;
    }

    if (funcionario1.funcionarioID === funcionario2.funcionarioID) {
      toastErro("Selecione dois funcionários diferentes para a equipe.");
      return;
    }

    const payload: CriarEquipeDTO & {
      removerImagem?: boolean;
      imgUrl?: string | null;
    } = {
      nomeEquipe,
      statusEquipeID: equipe?.statusEquipe?.statusEquipeID ?? 1,
      funcionariosIds: [funcionario1.funcionarioID, funcionario2.funcionarioID],
      img: imagemArquivo,
      removerImagem: imagemRemovida,
      ...(imagemRemovida ? { imgUrl: null } : {}),
    };

    try {
      if (idEdicao) {
        await atualizar(idEdicao, payload);
        toastInfo(`Equipe '${nomeEquipe}' editada com sucesso!`);
        router.push(`/detalheEquipe/${idEdicao}`);
      } else {
        await criar(payload);
        toastSucesso("Equipe adicionada com sucesso!");
        router.push("/equipe");
      }
    } catch {
      // O hook useEquipes já notifica a falha.
    }
  };

  const handleExcluir = async () => {
    if (!idEdicao || salvando) return;
    try {
      await remover(idEdicao);
      toastSucesso("Equipe excluída com sucesso!");
      router.push("/equipe");
    } catch {
      // O hook useEquipes já notifica a falha.
    }
  };

  return (
    <section className="grid4 gap-8 max_width">
      <article className="card between gap-8 max_height">
        <div className="flex_c gap-8">
          <h2>{idEdicao ? "Editar Equipe" : "Adicionar Equipe"}</h2>
          <div className="flex_c gap-4">
            <div className="center gap-4">
              <div>
                <InputImage
                  value={imagemValor}
                  disabled={salvando}
                  onChange={(file) => {
                    setImagemArquivo(file);
                    setImagemValor(file);
                    if (file) {
                      setImagemRemovida(false);
                    }
                  }}
                  onRemove={() => {
                    setImagemArquivo(null);
                    setImagemValor(null);
                    setImagemRemovida(true);
                  }}
                />
              </div>
              <div className="small_txt">
                <p>Observação:</p>
                <span>
                  Caso não tenha imagem, apenas as iniciais do nome da sua
                  equipe irão aparecer
                </span>
              </div>
            </div>

            <Input
              label="Nome da Equipe"
              placeholder="Equipe de Redes"
              icon="team"
              value={nomeEquipe}
              onChange={(e) => setNomeEquipe(e.target.value)}
              required
              errorMessage="Nome obrigatório"
            />
            <div className="flex_c gap-4">
              <Select
                label="1º Funcionário"
                placeholder="Selecione o primeiro funcionário"
                options={opcoesFuncionarios}
                value={funcionario1Id}
                onChange={(valor: string) => setFuncionario1Id(valor)}
                required
                errorMessage="1º Funcionário obrigatório"
              />
              {funcionario1 && (
                <div className="flex between center gap-2">
                  <div className="flex center gap-2">
                    <ImagemFuncionario
                      funcionarioID={funcionario1.funcionarioID}
                      imgUrl={funcionario1.imgUrl}
                      nome={funcionario1.nome}
                      size={40}
                      className="user"
                    />
                    <div>
                      <h5>{funcionario1.nome}</h5>
                      <p>{funcionario1.email}</p>
                    </div>
                  </div>

                  <Button
                    icon="cancel"
                    variant="secondary"
                    onClick={() => setFuncionario1Id("")}
                    noText
                  />
                </div>
              )}
            </div>

            <div className="flex_c gap-4">
              <Select
                label="2º Funcionário"
                placeholder="Selecione o segundo funcionário"
                options={opcoesFuncionarios}
                value={funcionario2Id}
                onChange={(valor: string) => setFuncionario2Id(valor)}
                required
                errorMessage="2º Funcionário obrigatório"
              />
              {funcionario2 && (
                <div className="flex between center gap-2">
                  <div className="flex center gap-2">
                    <ImagemFuncionario
                      funcionarioID={funcionario2.funcionarioID}
                      imgUrl={funcionario2.imgUrl}
                      nome={funcionario2.nome}
                      size={40}
                      className="user"
                    />
                    <div>
                      <h5>{funcionario2.nome}</h5>
                      <p>{funcionario2.email}</p>
                    </div>
                  </div>

                  <Button
                    icon="cancel"
                    variant="secondary"
                    onClick={() => setFuncionario2Id("")}
                    noText
                  />
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex between">
          {idEdicao ? (
            <Button
              icon="delete"
              variant="attention"
              className="delete"
              onClick={handleExcluir}
              loading={salvando}
              disabled={salvando}
              noText
            />
          ) : (
            <span />
          )}

          <Button
            icon={idEdicao ? "save" : "add"}
            onClick={handleSalvar}
            loading={salvando}
            disabled={salvando}
          >
            {salvando
              ? idEdicao
                ? "Salvando..."
                : "Adicionando..."
              : idEdicao
                ? "Salvar"
                : "Adicionar"}
          </Button>
        </div>
      </article>

      <article className={`card_scroll max_height`}>
        <Pesquisa
          value={termoPesquisa}
          onChange={(e) => setTermoPesquisa(e.target.value)}
          placeholder="Buscar funcionário..."
        />
        <div className="scroll gap-6">
          {carregandoFuncionarios ? (
            <EstadoCarregando mensagem="Carregando funcionários..." />
          ) : erroFuncionarios ? (
            <EstadoErro
              mensagem={erroFuncionarios}
              aoTentarNovamente={recarregarFuncionarios}
            />
          ) : funcionariosFiltrados.length === 0 ? (
            <p>Nenhum funcionário encontrado.</p>
          ) : (
            <div className="grid gap-8">
              {funcionariosFiltrados.map((funcionario) => {
                const idStr = String(funcionario.funcionarioID);
                const jaSelecionado =
                  funcionario1Id === idStr || funcionario2Id === idStr;

                const handleSelecionar = () => {
                  if (!funcionario1Id) {
                    setFuncionario1Id(idStr);
                    return;
                  }

                  if (!funcionario2Id && funcionario1Id !== idStr) {
                    setFuncionario2Id(idStr);
                    return;
                  }

                  if (!jaSelecionado) {
                    toastInfo(
                      "Os 2 funcionários da equipe já foram selecionados.",
                    );
                  }
                };

                return (
                  <div
                    key={funcionario.funcionarioID}
                    className="flex between center gap-2"
                    onClick={handleSelecionar}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="flex center gap-2">
                      <ImagemFuncionario
                        funcionarioID={funcionario.funcionarioID}
                        imgUrl={funcionario.imgUrl}
                        nome={funcionario.nome}
                        size={40}
                        className="user"
                      />
                      <div>
                        <h5>{funcionario.nome}</h5>
                        <p>{funcionario.email}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </article>
    </section>
  );
}

function ConteudoAdicionarEquipe() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");
  const idEdicao = idParam ? Number(idParam) : undefined;

  const { equipe, carregando, erro, recarregar } = useEquipe(idEdicao);

  if (idEdicao && carregando) {
    return <EstadoCarregando pagina mensagem="Carregando dados da equipe..." />;
  }

  if (idEdicao && (erro || !equipe)) {
    return (
      <EstadoErro
        mensagem={erro ?? "Equipe não encontrada."}
        aoTentarNovamente={recarregar}
      />
    );
  }

  const formKey = equipe ? `edit-${equipe.equipeID ?? idEdicao}` : "create";

  return <FormularioEquipe key={formKey} idEdicao={idEdicao} equipe={equipe} />;
}

export default function AdicionarEquipe() {
  return (
    <Main responsive>
      <Suspense
        fallback={
          <EstadoCarregando pagina mensagem="Carregando dados da equipe..." />
        }
      >
        <ConteudoAdicionarEquipe />
      </Suspense>
    </Main>
  );
}
