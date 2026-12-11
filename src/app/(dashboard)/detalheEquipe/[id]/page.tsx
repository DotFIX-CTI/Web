"use client";

import Main from "@/utils/main";
import Icon from "@/utils/icon";
import Button from "@/components/button";
import CardMapa from "@/components/cards/cardMapa";
import CardEquipe from "@/components/cards/cardEquipe";
import { useEquipe } from "@/hooks/useEquipe";
import { useParams, useRouter } from "next/navigation";
import { resolverClasseStatusEquipe } from "@/utils/status";
import { EstadoCarregando, EstadoErro } from "@/components/estado";

export default function DetalheEquipePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const equipeId = Number(params?.id);
  const idValido = Number.isInteger(equipeId) && equipeId > 0;

  const { equipe, carregando, erro, recarregar } = useEquipe(
    idValido ? equipeId : undefined,
  );

  if (!idValido) {
    return (
      <Main responsive>
        <section className="center_c gap-4">
          <EstadoErro mensagem="ID da equipe inválido." />
          <Button icon="left" link="/equipe" variant="secondary">
            Voltar
          </Button>
        </section>
      </Main>
    );
  }

  if (carregando) {
    return (
      <Main responsive>
        <EstadoCarregando pagina mensagem="Carregando detalhes da equipe..." />
      </Main>
    );
  }

  if (erro || !equipe) {
    return (
      <Main responsive>
        <section className="center_c gap-4">
          <EstadoErro
            mensagem={erro ?? "Equipe não encontrada."}
            aoTentarNovamente={recarregar}
          />
          <Button icon="left" link="/equipe" variant="secondary">
            Voltar
          </Button>
        </section>
      </Main>
    );
  }

  const statusLabel =
    equipe.statusEquipe?.nomeStatus ?? `Equipe #${equipe.equipeID}`;
  const classeStatus = resolverClasseStatusEquipe(equipe);

  return (
    <Main responsive>
      <section className="grid3 gap-12 max_width items-start">
        <div className="flex_c gap-8 min-w-0">
          <article className={`card between gap-4 ${classeStatus}`}>
            <div className="flex_c gap-4">
              <div className="flex_c">
                <h1 className="upper">{equipe.nomeEquipe}</h1>
                <h4>{statusLabel}</h4>
              </div>

              <p>{equipe.enderecoAtual || "Endereço não informado."}</p>

              {(equipe.latitude != null || equipe.longitude != null) && (
                <p className="flex gap-1 small_txt">
                  <Icon name="local" size={18} />
                  Lat: {equipe.latitude ?? "—"} | Long: {equipe.longitude ?? "—"}
                </p>
              )}
            </div>

            <div className="flex flex-wrap between gap-4">
              <Button
                icon="left"
                variant="secondary"
                onClick={() => router.back()}
              >
                Voltar
              </Button>
              <Button
                icon="edit"
                link={`/adicionarEquipe?id=${equipe.equipeID}`}
              >
                Editar
              </Button>
            </div>
          </article>

          <CardEquipe equipe={equipe} />
        </div>

        <div className="flex min-w-0 h-[720px] max-[1200px]:h-[500px]">
          <CardMapa equipe={equipe} />
        </div>
      </section>
    </Main>
  );
}
