// Repositório do módulo Prescrição: receitas emitidas, sempre ligadas a um atendimento.
import { criarColecao } from "./colecao.js";

export const prescricoes = criarColecao("prescricoes", [
  { id: 1, atendimentoId: 2, veterinarioId: 1, emitidaEm: "2026-02-02T10:10:00.000Z", disponibilizadaEm: null,
    itens: [{ medicamento: "Gotas otológicas", posologia: "5 gotas no ouvido, 2 vezes ao dia", duracao: "7 dias" }],
    orientacoes: "Evitar molhar o ouvido durante o tratamento." },
]);
