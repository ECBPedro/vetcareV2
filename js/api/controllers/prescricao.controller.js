// Controller do módulo Prescrição (só o Veterinário).
import * as prescricao from "../../modulos/prescricao/index.js";
import { atendimentosDoVeterinario } from "../../modulos/prontuario/index.js";
import { executar } from "../executar.js";

const autor = (sessao) => ({ id: sessao.id, nome: sessao.nome, perfil: sessao.perfil });

// Atendimentos do veterinário que ainda não têm prescrição (composição feita aqui, na API, para os módulos não se enrolarem).
export const atendimentosParaPrescrever = () => executar("prescricao:emitir", (s) =>
  atendimentosDoVeterinario(autor(s)).filter((a) => !prescricao.atendimentoTemPrescricao(a.id)));
export const emitirPrescricao = (dados) => executar("prescricao:emitir", (s) => prescricao.emitirPrescricao(dados, autor(s)));
export const disponibilizarPrescricao = (id) => executar("prescricao:emitir", (s) => prescricao.disponibilizarPrescricao(Number(id), autor(s)));
export const detalharPrescricao = (id) => executar("prescricao:emitir", (s) => prescricao.detalharPrescricao(Number(id), autor(s)));
