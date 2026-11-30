// Controller do módulo Relatórios e Dashboard (REQ 15): só o Administrador consulta.
import * as relatorios from "../../modulos/relatorios/index.js";
import { executar } from "../executar.js";

relatorios.iniciarDashboard();   // liga o cache do dashboard aos eventos de pagamento e atendimento

const autor = (sessao) => ({ id: sessao.id, nome: sessao.nome, perfil: sessao.perfil });

export const resumoFinanceiro = (periodo) => executar("dashboard:consultar", (s) => relatorios.resumoFinanceiro(periodo, autor(s)));
