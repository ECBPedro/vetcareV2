// Regras do módulo Relatórios e Dashboard (REQ 15 Dashboard Financeiro).
// Só LEITURA: este módulo nunca altera dados de outros módulos; ele só pergunta pela interface pública deles.
import { ultimosPagamentos } from "../financeiro/index.js";
import { consultasRealizadas } from "../agendamento/index.js";
import { ErroDeNegocio } from "../../compartilhado/validacao.js";
import { somarDias } from "../../compartilhado/datas.js";
import { obter, guardar, invalidar } from "../../infraestrutura/cache/cache.js";
import { assinar } from "../../compartilhado/eventos.js";

const PREFIXO = "dashboard:";
const MAXIMO_DE_DIAS = 366;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

// Pré-cálculo (ADR-04): o resultado de cada período fica guardado no cache e é descartado
// sempre que entra um pagamento ou um atendimento novo. Chamado uma vez pelo controller.
let ligado = false;
export function iniciarDashboard() {
  if (ligado) return;
  ligado = true;
  assinar("PagamentoRegistrado", () => invalidar(PREFIXO));
  assinar("AtendimentoRegistrado", () => invalidar(PREFIXO));
}

function exigirAdministrador(autor) {
  if (autor?.perfil !== "ADMINISTRADOR") throw new ErroDeNegocio("Você não tem permissão para esta ação.");
}

function validarPeriodo(de, ate) {
  if (!DATA.test(String(de ?? "")) || !DATA.test(String(ate ?? ""))) throw new ErroDeNegocio("Informe a data inicial e a data final.");
  if (de > ate) throw new ErroDeNegocio("A data inicial não pode ser depois da data final.");
  if (somarDias(de, MAXIMO_DE_DIAS - 1) < ate) throw new ErroDeNegocio(`O período pode ter no máximo ${MAXIMO_DE_DIAS} dias.`);
}

const somar = (pagamentos) => pagamentos.reduce((soma, p) => soma + p.valorCentavos, 0);

// Valores recebidos, atendimentos realizados e ticket médio de um período (datas inclusas), mais o total por semana.
export function resumoFinanceiro({ de, ate } = {}, autor) {
  exigirAdministrador(autor);
  validarPeriodo(de, ate);

  const chave = `${PREFIXO}${de}:${ate}`;
  const pronto = obter(chave);
  if (pronto) return { ...pronto };                                   // já calculado: não refaz a conta

  const noPeriodo = (data) => data >= de && data <= ate;
  const pagamentos = ultimosPagamentos(autor, Number.MAX_SAFE_INTEGER).filter((p) => noPeriodo(p.data));
  const atendimentos = consultasRealizadas().filter((c) => noPeriodo(c.data)).length;
  const recebidoCentavos = somar(pagamentos);

  const semanas = [];                                                 // blocos de 7 dias a partir da data inicial
  for (let inicio = de; inicio <= ate; inicio = somarDias(inicio, 7)) {
    const fimDaSemana = somarDias(inicio, 6);
    const fim = fimDaSemana < ate ? fimDaSemana : ate;
    semanas.push({ inicio, fim, recebidoCentavos: somar(pagamentos.filter((p) => p.data >= inicio && p.data <= fim)) });
  }

  const resultado = {
    de, ate, recebidoCentavos, quantidadeDePagamentos: pagamentos.length, atendimentos,
    ticketMedioCentavos: atendimentos > 0 ? Math.round(recebidoCentavos / atendimentos) : 0,   // recebido ÷ atendimentos
    semanas, calculadoEm: new Date().toISOString(),
  };
  guardar(chave, resultado);
  return { ...resultado };
}
