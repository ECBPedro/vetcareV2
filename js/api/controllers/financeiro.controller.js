// Controller do módulo Financeiro (a Recepcionista registra; o Administrador pode consultar).
import * as financeiro from "../../modulos/financeiro/index.js";
import { executar } from "../executar.js";

const autor = (sessao) => ({ id: sessao.id, nome: sessao.nome, perfil: sessao.perfil });

export const consultasParaReceber = () => executar("pagamento:registrar", (s) => financeiro.consultasParaReceber(autor(s)));
export const registrarPagamento = (dados) => executar("pagamento:registrar", (s) => financeiro.registrarPagamento(dados, autor(s)));
export const ultimosPagamentos = (limite) => executar("pagamento:consultar", (s) => financeiro.ultimosPagamentos(autor(s), limite));
