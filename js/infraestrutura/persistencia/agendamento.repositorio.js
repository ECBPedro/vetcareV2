// Repositório do módulo Agendamento. Os dados de teste usam a data de hoje, para a agenda nunca ficar vazia.
import { criarColecao } from "./colecao.js";
import { hoje } from "../../compartilhado/datas.js";

export const consultas = criarColecao("consultas", () => [
  { id: 1, animalId: 1, tutorId: 1, veterinarioId: 1, data: hoje(), hora: "09:00", status: "AGENDADA" },
  { id: 2, animalId: 2, tutorId: 1, veterinarioId: 2, data: hoje(), hora: "09:30", status: "AGENDADA" },
  { id: 3, animalId: 3, tutorId: 2, veterinarioId: 1, data: hoje(), hora: "10:00", status: "AGENDADA" },
  { id: 4, animalId: 4, tutorId: 3, veterinarioId: 2, data: hoje(), hora: "11:00", status: "CANCELADA" },
  // Consultas antigas já atendidas (o histórico do prontuário aparece desde o primeiro acesso).
  { id: 5, animalId: 1, tutorId: 1, veterinarioId: 2, data: "2026-06-14", hora: "10:00", status: "REALIZADA" },
  { id: 6, animalId: 1, tutorId: 1, veterinarioId: 1, data: "2026-02-02", hora: "09:30", status: "REALIZADA" },
  { id: 7, animalId: 3, tutorId: 2, veterinarioId: 1, data: "2026-03-10", hora: "14:00", status: "REALIZADA" },
]);
