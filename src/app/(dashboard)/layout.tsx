import Header from "@/components/header";
import Menubar from "@/components/menubar";
import { EstadoCarregando } from "@/components/estado";
import { Suspense, ReactNode } from "react";
import { VisualizacaoProvider } from "@/context/visualizacaoContext";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <VisualizacaoProvider>
      <Header />
      <Suspense fallback={null}>
        <Menubar />
      </Suspense>
      <Suspense fallback={<EstadoCarregando />}>{children}</Suspense>
    </VisualizacaoProvider>
  );
}
