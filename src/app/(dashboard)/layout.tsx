import Header from "@/components/header";
import Menubar from "@/components/menubar";
import ProtecaoRota from "@/components/protecaoRota";
import { EstadoCarregando } from "@/components/estado";
import { Suspense, ReactNode } from "react";
import { VisualizacaoProvider } from "@/context/visualizacaoContext";
import { NotificacoesProvider } from "@/context/notificacoesContext";

// A validação de instant navigation roda sem sessão; o ProtecaoRota bloqueia o
// render dos children nesse cenário (rotas são protegidas por design).
export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ProtecaoRota>
      <NotificacoesProvider>
        <VisualizacaoProvider>
          <Header />
          <Suspense fallback={null}>
            <Menubar />
          </Suspense>
          <Suspense fallback={<EstadoCarregando pagina />}>{children}</Suspense>
        </VisualizacaoProvider>
      </NotificacoesProvider>
    </ProtecaoRota>
  );
}
