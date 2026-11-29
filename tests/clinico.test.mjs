// Testes do REQ 12 (Vacinação), REQ 13 (Prescrição) e REQ 14 (Pagamento). Rodar com: node --test
import "./preparar-ambiente.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { login } from "../js/api/controllers/auth.controller.js";
import { salvar } from "../js/infraestrutura/persistencia/armazenamento.js";
import * as vacinas from "../js/api/controllers/vacinacao.controller.js";
import * as receitas from "../js/api/controllers/prescricao.controller.js";
import * as financeiro from "../js/api/controllers/financeiro.controller.js";
import * as prontuario from "../js/api/controllers/prontuario.controller.js";
import { hoje } from "../js/compartilhado/datas.js";

const entrar = (email, senha) => salvar("token", login({ email, senha }).token);
const paulo = () => entrar("paulo.reis@clinica.com", "vet12345");
const ana = () => entrar("ana.souza@clinica.com", "recep123");
const atendimento = { anamnese: "Apatia há 2 dias.", diagnostico: "Gastroenterite leve", procedimentos: "Hidratação" };
const item = { medicamento: "Metronidazol 250 mg", posologia: "1 comprimido a cada 12 horas", duracao: "5 dias" };

test.beforeEach(() => { localStorage.clear(); });

// ---------------- REQ 12 ----------------
test("REQ 12: só o veterinário registra e consulta vacinas", () => {
  ana();
  assert.equal(vacinas.registrarVacina({ animalId: 1, tipo: "V10 (múltipla)", aplicacao: "2026-05-01" }).codigo, 403);
  assert.equal(vacinas.consultarCarteira(1).codigo, 403);
});

test("REQ 12: registra a vacina, mostra na carteira (mais recente primeiro) e marca as vencidas", () => {
  paulo();
  const r = vacinas.registrarVacina({ animalId: 1, tipo: "Leishmaniose", aplicacao: "2026-01-01", proximaDose: "2026-02-01" });
  assert.equal(r.ok, true);
  assert.equal(r.dados.registradoPor, "Dr. Paulo Reis");
  const carteira = vacinas.consultarCarteira(1).dados;
  assert.equal(carteira.length, 4);
  assert.deepEqual(carteira.map((v) => v.tipo).slice(0, 2), ["V10 (múltipla)", "Antirrábica"]);
  assert.equal(carteira.find((v) => v.tipo === "Leishmaniose").vencida, true);
  assert.equal(carteira.find((v) => v.tipo === "V10 (múltipla)").vencida, false);
});

test("REQ 12: validações (tipo, datas, nascimento) e próxima dose opcional", () => {
  paulo();
  const base = { animalId: 1, tipo: "Antirrábica", aplicacao: "2026-05-01" };
  assert.equal(vacinas.registrarVacina({ ...base, tipo: "Poção" }).erro, "Escolha o tipo da vacina.");
  assert.equal(vacinas.registrarVacina({ ...base, aplicacao: "" }).erro, "Informe a data de aplicação.");
  assert.equal(vacinas.registrarVacina({ ...base, aplicacao: "2999-01-01" }).erro, "A data de aplicação não pode ser futura.");
  assert.equal(vacinas.registrarVacina({ ...base, aplicacao: "2020-01-01" }).erro, "A aplicação não pode ser anterior ao nascimento do animal.");
  assert.equal(vacinas.registrarVacina({ ...base, proximaDose: "2026-05-01" }).erro, "A próxima dose deve ser depois da data de aplicação.");
  assert.equal(vacinas.registrarVacina({ ...base, animalId: 999 }).erro, "Selecione um animal ativo.");
  const semReforco = vacinas.registrarVacina(base);
  assert.equal(semReforco.ok, true);
  assert.equal(semReforco.dados.proximaDose, null);
});

// ---------------- REQ 13 ----------------
test("REQ 13: só o veterinário vinculado emite; recepcionista recebe 403", () => {
  ana();
  assert.equal(receitas.emitirPrescricao({ atendimentoId: 3, itens: [item] }).codigo, 403);
  entrar("marta.nunes@clinica.com", "vet12345");                     // sem vínculo ao cadastro de veterinários
  assert.match(receitas.atendimentosParaPrescrever().erro, /não está vinculado/);
});

test("REQ 13: lista só atendimentos próprios sem prescrição e emite uma prescrição por atendimento", () => {
  paulo();
  assert.deepEqual(receitas.atendimentosParaPrescrever().dados.map((a) => a.animalNome), ["Bob"]);   // o do Thor já tem prescrição
  assert.equal(receitas.emitirPrescricao({ atendimentoId: 3, itens: [] }).erro, "Inclua pelo menos um medicamento.");
  assert.equal(receitas.emitirPrescricao({ atendimentoId: 3, itens: [{ ...item, posologia: "" }] }).erro, "Informe a posologia do item 1.");
  assert.equal(receitas.emitirPrescricao({ atendimentoId: 1, itens: [item] }).erro, "Este atendimento foi feito por outro veterinário.");
  assert.equal(receitas.emitirPrescricao({ atendimentoId: 2, itens: [item] }).erro, "Este atendimento já possui prescrição.");
  const ok = receitas.emitirPrescricao({ atendimentoId: 3, itens: [item], orientacoes: "Repouso." });
  assert.equal(ok.ok, true);
  assert.equal(receitas.emitirPrescricao({ atendimentoId: 3, itens: [item] }).erro, "Este atendimento já possui prescrição.");
  assert.deepEqual(receitas.atendimentosParaPrescrever().dados, []);
});

test("REQ 13: disponibilizar ao tutor (uma vez só) e folha de impressão com CRMV", () => {
  paulo();
  const p = receitas.emitirPrescricao({ atendimentoId: 3, itens: [item] }).dados;
  assert.equal(receitas.disponibilizarPrescricao(p.id).ok, true);
  assert.equal(receitas.disponibilizarPrescricao(p.id).erro, "Esta prescrição já foi disponibilizada ao tutor.");
  const folha = receitas.detalharPrescricao(p.id).dados;
  assert.equal(folha.animalNome, "Bob");
  assert.equal(folha.tutorNome, "Rui Santos");
  assert.equal(folha.crmv, "BA-00001");
});

test("REQ 11 + 13: o histórico do prontuário traz a prescrição de cada atendimento", () => {
  paulo();
  const otite = prontuario.consultarProntuario(1).dados.itens.find((i) => i.diagnostico === "Otite externa");
  assert.equal(otite.prescricao.itens[0].medicamento, "Gotas otológicas");
  const rotina = prontuario.consultarProntuario(1).dados.itens.find((i) => i.diagnostico === "Consulta de rotina");
  assert.equal(rotina.prescricao, null);
});

// ---------------- REQ 14 ----------------
test("REQ 14: só a recepcionista registra; administrador consulta; veterinário não acessa", () => {
  paulo();
  assert.equal(financeiro.registrarPagamento({ consultaId: 7, valor: "50", forma: "Pix", data: hoje() }).codigo, 403);
  assert.equal(financeiro.ultimosPagamentos().codigo, 403);
  entrar("carlos.silva@clinica.com", "admin123");
  assert.equal(financeiro.registrarPagamento({ consultaId: 7, valor: "50", forma: "Pix", data: hoje() }).codigo, 403);
  assert.equal(financeiro.ultimosPagamentos().ok, true);
});

test("REQ 14: lista as consultas realizadas com saldo e controla o saldo a cada pagamento", () => {
  ana();
  const lista = financeiro.consultasParaReceber().dados;
  assert.deepEqual(lista.map((c) => [c.id, c.saldo]), [[7, 18000], [6, 8500]]);          // a consulta 5 já está paga
  assert.equal(financeiro.registrarPagamento({ consultaId: 7, valor: "R$ 100,00", forma: "Pix", data: "2026-03-10" }).ok, true);
  assert.match(financeiro.registrarPagamento({ consultaId: 7, valor: "100", forma: "Pix", data: "2026-03-10" }).erro, /excede o saldo a receber/);
  assert.equal(financeiro.registrarPagamento({ consultaId: 7, valor: "80,00", forma: "Dinheiro", data: "2026-03-10" }).ok, true);
  assert.deepEqual(financeiro.consultasParaReceber().dados.map((c) => c.id), [6]);       // a 7 está quitada
});

test("REQ 14: validações (valor, forma, parcelas, datas, consulta)", () => {
  ana();
  const ok = { consultaId: 7, valor: "50,00", forma: "Pix", data: "2026-03-10" };
  assert.equal(financeiro.registrarPagamento({ ...ok, valor: "abc" }).erro, "Valor inválido: use o formato 180,00.");
  assert.equal(financeiro.registrarPagamento({ ...ok, valor: "0" }).erro, "O valor recebido deve ser maior que zero.");
  assert.equal(financeiro.registrarPagamento({ ...ok, forma: "Cheque" }).erro, "Escolha a forma de pagamento.");
  assert.equal(financeiro.registrarPagamento({ ...ok, parcelas: 3 }).erro, "Só o cartão de crédito pode ser parcelado.");
  assert.equal(financeiro.registrarPagamento({ ...ok, forma: "Cartão de crédito", parcelas: 9 }).erro, "Parcelas: de 1 a 6.");
  assert.equal(financeiro.registrarPagamento({ ...ok, forma: "Cartão de crédito", parcelas: 3 }).ok, true);
  assert.equal(financeiro.registrarPagamento({ ...ok, data: "2999-01-01" }).erro, "A data do pagamento não pode ser futura.");
  assert.equal(financeiro.registrarPagamento({ ...ok, data: "2026-03-09" }).erro, "O pagamento não pode ser anterior à consulta.");
  assert.equal(financeiro.registrarPagamento({ ...ok, consultaId: 1 }).erro, "Selecione uma consulta realizada.");   // consulta de hoje ainda não atendida
});

test("REQ 10 + 14: depois de atender, a consulta aparece para receber; últimos pagamentos em ordem", () => {
  paulo();
  prontuario.registrarAtendimento({ consultaId: 1, ...atendimento });
  ana();
  assert.equal(financeiro.consultasParaReceber().dados[0].id, 1);                         // a mais recente primeiro
  financeiro.registrarPagamento({ consultaId: 1, valor: "180,00", forma: "Pix", data: hoje() });
  const ultimos = financeiro.ultimosPagamentos().dados;
  assert.equal(ultimos[0].animalNome, "Thor");
  assert.equal(ultimos[0].valorCentavos, 18000);
  assert.equal(ultimos.length, 3);
});
