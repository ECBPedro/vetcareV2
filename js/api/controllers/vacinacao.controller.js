// Controller do módulo Vacinação (só o Veterinário).
import * as vacinacao from "../../modulos/vacinacao/index.js";
import { executar } from "../executar.js";

const autor = (sessao) => ({ id: sessao.id, nome: sessao.nome, perfil: sessao.perfil });

export const registrarVacina = (dados) => executar("vacina:registrar", (s) => vacinacao.registrarVacina(dados, autor(s)));
export const consultarCarteira = (animalId) => executar("vacina:consultar", (s) => vacinacao.consultarCarteira(Number(animalId), autor(s)));
