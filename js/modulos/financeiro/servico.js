// Regras do módulo Financeiro (REQ 14 Registrar Pagamento). O sistema só REGISTRA: não há gateway nem maquininha (premissa P3 da Etapa 1).
import { pagamentos } from "../../infraestrutura/persistencia/financeiro.repositorio.js";
import { consultasRealizadas } from "../agendamento/index.js";          // Financeiro depende do Agendamento (Etapa 1)
import { ErroDeNegocio } from "../../compartilhado/validacao.js";
import { paraCentavos, formatarReais } from "../../compartilhado/dinheiro.js";
import { publicar } from "../../compartilhado/eventos.js";
import { hoje } from "../../compartilhado/datas.js";

export const VALOR_DA_CONSULTA = 18000;                                // R$ 180,00 (preço único, premissa desta Sprint)
export const FORMAS_DE_PAGAMENTO = ["Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito"];
const MAXIMO_DE_PARCELAS = 6;

const totalPago = (consultaId) => pagamentos.listar().filter((p) => p.consultaId === consultaId).reduce((soma, p) => soma + p.valorCentavos, 0);

function exigirPerfil(autor, perfis) {
  if (!perfis.includes(autor?.perfil)) throw new ErroDeNegocio("Você não tem permissão para esta ação.");
}

// Consultas realizadas que ainda têm saldo a receber.
export function consultasParaReceber(autor) {
  exigirPerfil(autor, ["RECEPCIONISTA"]);
  return consultasRealizadas()
    .map((c) => { const pago = totalPago(c.id); return { ...c, total: VALOR_DA_CONSULTA, pago, saldo: VALOR_DA_CONSULTA - pago }; })
    .filter((c) => c.saldo > 0);
}

export function registrarPagamento(dados, autor) {
  exigirPerfil(autor, ["RECEPCIONISTA"]);
  const consulta = consultasRealizadas().find((c) => c.id === Number(dados.consultaId));
  if (!consulta) throw new ErroDeNegocio("Selecione uma consulta realizada.");

  const valorCentavos = paraCentavos(dados.valor);
  if (valorCentavos <= 0) throw new ErroDeNegocio("O valor recebido deve ser maior que zero.");
  const saldo = VALOR_DA_CONSULTA - totalPago(consulta.id);
  if (valorCentavos > saldo) throw new ErroDeNegocio(`O valor excede o saldo a receber (${formatarReais(saldo)}).`);

  if (!FORMAS_DE_PAGAMENTO.includes(dados.forma)) throw new ErroDeNegocio("Escolha a forma de pagamento.");
  const parcelas = Number(dados.parcelas || 1);
  if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > MAXIMO_DE_PARCELAS) throw new ErroDeNegocio(`Parcelas: de 1 a ${MAXIMO_DE_PARCELAS}.`);
  if (dados.forma !== "Cartão de crédito" && parcelas !== 1) throw new ErroDeNegocio("Só o cartão de crédito pode ser parcelado.");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dados.data ?? ""))) throw new ErroDeNegocio("Informe a data do pagamento.");
  if (dados.data > hoje()) throw new ErroDeNegocio("A data do pagamento não pode ser futura.");
  if (dados.data < consulta.data) throw new ErroDeNegocio("O pagamento não pode ser anterior à consulta.");

  const salvo = pagamentos.salvar({ consultaId: consulta.id, valorCentavos, forma: dados.forma, parcelas, data: dados.data, registradoPor: autor.nome });
  publicar("PagamentoRegistrado", { autor, recurso: "pagamento", recursoId: salvo.id });
  return salvo;
}

// Últimos pagamentos (mais recentes primeiro), com o nome do animal.
export function ultimosPagamentos(autor, limite = 5) {
  exigirPerfil(autor, ["RECEPCIONISTA", "ADMINISTRADOR"]);
  const consultas = new Map(consultasRealizadas().map((c) => [c.id, c]));
  return [...pagamentos.listar()]
    .sort((a, b) => (b.data + String(b.id).padStart(6, "0")).localeCompare(a.data + String(a.id).padStart(6, "0")))
    .slice(0, limite)
    .map((p) => ({ ...p, animalNome: consultas.get(p.consultaId)?.animalNome ?? "—" }));
}
