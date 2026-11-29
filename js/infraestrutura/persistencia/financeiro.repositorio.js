// Repositório do módulo Financeiro: pagamentos recebidos. Valores em centavos.
import { criarColecao } from "./colecao.js";

export const pagamentos = criarColecao("pagamentos", [
  { id: 1, consultaId: 5, valorCentavos: 18000, forma: "Pix",               parcelas: 1, data: "2026-06-14", registradoPor: "Ana Souza" },
  { id: 2, consultaId: 6, valorCentavos: 9500,  forma: "Cartão de crédito", parcelas: 1, data: "2026-02-02", registradoPor: "Ana Souza" },
]);
