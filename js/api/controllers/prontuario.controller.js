// Controller do módulo Prontuário e Atendimento (só o Veterinário).
import * as prontuario from "../../modulos/prontuario/index.js";
import { executar } from "../executar.js";

// Quem está pedindo (vem do token, nunca da tela). Vai para a auditoria.
const autor = (sessao) => ({ id: sessao.id, nome: sessao.nome, perfil: sessao.perfil });

export const consultasParaAtender = () => executar("atendimento:registrar", (s) => prontuario.consultasParaAtender(autor(s)));
export const detalharConsulta = (id) => executar("atendimento:registrar", (s) => prontuario.detalharConsulta(Number(id), autor(s)));
export const registrarAtendimento = (dados) => executar("atendimento:registrar", (s) => prontuario.registrarAtendimento(dados, autor(s)));
export const consultarProntuario = (animalId, opcoes) =>
  executar("prontuario:consultar", (s) => prontuario.consultarProntuario(Number(animalId), autor(s), opcoes));
