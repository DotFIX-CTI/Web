import Header from "@/components/header";
import Menubar from "@/components/menubar";
import ProtecaoRota from "@/components/protecaoRota";
import { EstadoCarregando } from "@/components/estado";
import { Suspense, ReactNode } from "react";
import { VisualizacaoProvider } from "@/context/visualizacaoContext";
import { NotificacoesProvider } from "@/context/notificacoesContext";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ProtecaoRota>
      <NotificacoesProvider>
        <VisualizacaoProvider>
          <Header />
          <Suspense fallback={null}>
            <Menubar />
          </Suspense>
          <Suspense fallback={<EstadoCarregando />}>{children}</Suspense>
        </VisualizacaoProvider>
      </NotificacoesProvider>
    </ProtecaoRota>
  );
}
