// Repositório do módulo Vacinação: vacinas aplicadas (carteira de vacinação do animal).
import { criarColecao } from "./colecao.js";

export const vacinas = criarColecao("vacinas", [
  { id: 1, animalId: 1, tipo: "V10 (múltipla)", aplicacao: "2026-03-10", proximaDose: "2027-03-10", registradoPor: "Dr. Paulo Reis" },
  { id: 2, animalId: 1, tipo: "Antirrábica",    aplicacao: "2026-03-10", proximaDose: "2027-03-10", registradoPor: "Dr. Paulo Reis" },
  { id: 3, animalId: 1, tipo: "Gripe canina",   aplicacao: "2025-09-15", proximaDose: "2026-09-15", registradoPor: "Dra. Marta Nunes" },
]);
