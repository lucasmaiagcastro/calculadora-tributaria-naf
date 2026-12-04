import { useContext } from "react";
import { SimulacaoContext } from "./SimulacaoContext";

export function useSimulacao() {
  const contexto = useContext(SimulacaoContext);
  if (!contexto) {
    throw new Error("useSimulacao deve ser usado dentro de um SimulacaoProvider.");
  }
  return contexto;
}
