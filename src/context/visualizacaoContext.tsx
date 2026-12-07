"use client";

import {
  createContext,
  useContext,
  useState,
  Dispatch,
  SetStateAction,
  ReactNode,
} from "react";

interface VisualizacaoContextData {
  buscaAberta: boolean;
  setBuscaAberta: Dispatch<SetStateAction<boolean>>;
  termoBusca: string;
  setTermoBusca: Dispatch<SetStateAction<string>>;
  apenasHistorico: boolean;
  setApenasHistorico: Dispatch<SetStateAction<boolean>>;
  statusFiltro: string;
  setStatusFiltro: Dispatch<SetStateAction<string>>;
}

const VisualizacaoContext = createContext<VisualizacaoContextData | undefined>(
  undefined,
);

export function VisualizacaoProvider({ children }: { children: ReactNode }) {
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [termoBusca, setTermoBusca] = useState("");
  const [apenasHistorico, setApenasHistorico] = useState(false);
  const [statusFiltro, setStatusFiltro] = useState("TODOS");

  return (
    <VisualizacaoContext.Provider
      value={{
        buscaAberta,
        setBuscaAberta,
        termoBusca,
        setTermoBusca,
        apenasHistorico,
        setApenasHistorico,
        statusFiltro,
        setStatusFiltro,
      }}
    >
      {children}
    </VisualizacaoContext.Provider>
  );
}

export function useVisualizacao() {
  const context = useContext(VisualizacaoContext);
  if (!context) {
    throw new Error(
      "useVisualizacao deve ser usado dentro de um VisualizacaoProvider",
    );
  }
  return context;
}
