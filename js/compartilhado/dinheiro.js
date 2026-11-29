// Dinheiro sempre em CENTAVOS (número inteiro): evita erros de arredondamento como 0,1 + 0,2.
import { ErroDeNegocio } from "./validacao.js";

// Aceita "180", "180,5", "R$ 1.234,56"... e devolve centavos.
export function paraCentavos(texto) {
  const limpo = String(texto ?? "").replace(/[R$\s]/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) throw new ErroDeNegocio("Valor inválido: use o formato 180,00.");
  const [inteiro, decimais = ""] = limpo.replace(/\./g, "").split(",");
  return Number(inteiro) * 100 + Number(decimais.padEnd(2, "0"));
}

export const formatarReais = (centavos) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
