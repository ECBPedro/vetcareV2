// Repositório do módulo Prontuário: atendimentos realizados. Só inclusão: um atendimento registrado não é apagado.
import { criarColecao } from "./colecao.js";

export const atendimentos = criarColecao("atendimentos", [
  { id: 1, consultaId: 5, animalId: 1, veterinarioId: 2, data: "2026-06-14", hora: "10:00",
    anamnese: "Retorno de rotina, sem queixas do tutor.", diagnostico: "Consulta de rotina", procedimentos: "Exame clínico geral e pesagem.", registradoEm: "2026-06-14T10:40:00.000Z" },
  { id: 2, consultaId: 6, animalId: 1, veterinarioId: 1, data: "2026-02-02", hora: "09:30",
    anamnese: "Tutor relata coceira e balanço frequente da cabeça.", diagnostico: "Otite externa", procedimentos: "Limpeza do ouvido e medicação tópica.", registradoEm: "2026-02-02T10:05:00.000Z" },
  { id: 3, consultaId: 7, animalId: 3, veterinarioId: 1, data: "2026-03-10", hora: "14:00",
    anamnese: "Claudicação na pata traseira após brincadeira.", diagnostico: "Entorse leve", procedimentos: "Repouso e anti-inflamatório.", registradoEm: "2026-03-10T14:30:00.000Z" },
]);
