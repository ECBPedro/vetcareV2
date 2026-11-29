// Controller do módulo Prontuário e Atendimento (só o Veterinário).
import * as prontuario from "../../modulos/prontuario/index.js";
import { buscarPrescricaoPorAtendimento } from "../../modulos/prescricao/index.js";
import { executar } from "../executar.js";

// Quem está pedindo (vem do token, nunca da tela). Vai para a auditoria.
const autor = (sessao) => ({ id: sessao.id, nome: sessao.nome, perfil: sessao.perfil });

export const consultasParaAtender = () => executar("atendimento:registrar", (s) => prontuario.consultasParaAtender(autor(s)));
export const detalharConsulta = (id) => executar("atendimento:registrar", (s) => prontuario.detalharConsulta(Number(id), autor(s)));
export const registrarAtendimento = (dados) => executar("atendimento:registrar", (s) => prontuario.registrarAtendimento(dados, autor(s)));
// O histórico mostra também a prescrição de cada atendimento (REQ 11): a API junta os dois módulos.
export const consultarProntuario = (animalId, opcoes) =>
  executar("prontuario:consultar", (s) => {
    const historico = prontuario.consultarProntuario(Number(animalId), autor(s), opcoes);
    return { ...historico, itens: historico.itens.map((a) => ({ ...a, prescricao: buscarPrescricaoPorAtendimento(a.id) })) };
  });
