// Testes do REQ 15 (Dashboard Financeiro). Rodar com: node --test
import "./preparar-ambiente.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { login } from "../js/api/controllers/auth.controller.js";
import { salvar } from "../js/infraestrutura/persistencia/armazenamento.js";
import { invalidar } from "../js/infraestrutura/cache/cache.js";
import * as relatorios from "../js/api/controllers/relatorios.controller.js";
import * as prontuario from "../js/api/controllers/prontuario.controller.js";
import * as financeiro from "../js/api/controllers/financeiro.controller.js";
import { hoje } from "../js/compartilhado/datas.js";

const entrar = (email, senha) => salvar("token", login({ email, senha }).token);
const admin = () => entrar("carlos.silva@clinica.com", "admin123");
const ana = () => entrar("ana.souza@clinica.com", "recep123");
const paulo = () => entrar("paulo.reis@clinica.com", "vet12345");

// Dados de teste: 3 consultas realizadas e 2 pagamentos (R$ 180,00 em 14/06 e R$ 95,00 em 02/02), todos em 2026.
const ANO_2026 = { de: "2026-01-01", ate: "2026-12-31" };

// Atende a consulta 1 (de hoje) e recebe R$ 180,00 dela: gera 1 atendimento e 1 pagamento de hoje.
function atenderEReceber() {
  paulo();
  assert.equal(prontuario.registrarAtendimento({ consultaId: 1, anamnese: "Apatia.", diagnostico: "Gastroenterite leve", procedimentos: "" }).ok, true);
  ana();
  assert.equal(financeiro.registrarPagamento({ consultaId: 1, valor: "180,00", forma: "Pix", data: hoje() }).ok, true);
}

test.beforeEach(() => { localStorage.clear(); invalidar("dashboard:"); });   // o cache fica na memória: limpa a cada teste

test("REQ 15: só o administrador vê o dashboard", () => {
  assert.equal(relatorios.resumoFinanceiro(ANO_2026).codigo, 401);   // sem login
  ana();
  assert.equal(relatorios.resumoFinanceiro(ANO_2026).codigo, 403);
  paulo();
  assert.equal(relatorios.resumoFinanceiro(ANO_2026).codigo, 403);
  admin();
  assert.equal(relatorios.resumoFinanceiro(ANO_2026).ok, true);
});

test("REQ 15: soma os valores recebidos, conta os atendimentos e calcula o ticket médio", () => {
  admin();
  const r = relatorios.resumoFinanceiro(ANO_2026).dados;
  assert.equal(r.recebidoCentavos, 27500);          // 18000 + 9500
  assert.equal(r.quantidadeDePagamentos, 2);
  assert.equal(r.atendimentos, 3);                  // consultas realizadas em 2026
  assert.equal(r.ticketMedioCentavos, 9167);        // 27500 / 3, arredondado
});

test("REQ 15: só entra o que está dentro do período (datas inclusas)", () => {
  admin();
  const junho = relatorios.resumoFinanceiro({ de: "2026-06-14", ate: "2026-06-14" }).dados;   // um dia só
  assert.equal(junho.recebidoCentavos, 18000);
  assert.equal(junho.atendimentos, 1);
  const vazio = relatorios.resumoFinanceiro({ de: "2026-07-01", ate: "2026-07-31" }).dados;
  assert.equal(vazio.recebidoCentavos, 0);
  assert.equal(vazio.atendimentos, 0);
  assert.equal(vazio.ticketMedioCentavos, 0);       // sem atendimento não divide por zero
});

test("REQ 15: divide o período em semanas de 7 dias e as semanas somam o total", () => {
  admin();
  const r = relatorios.resumoFinanceiro(ANO_2026).dados;
  assert.equal(r.semanas.length, 53);
  assert.equal(r.semanas[0].inicio, "2026-01-01");
  assert.equal(r.semanas[52].fim, "2026-12-31");     // a última semana termina na data final
  assert.equal(r.semanas[4].recebidoCentavos, 9500); // 29/01 a 04/02 (pagamento de 02/02)
  assert.equal(r.semanas[23].recebidoCentavos, 18000); // 11/06 a 17/06 (pagamento de 14/06)
  assert.equal(r.semanas.reduce((soma, s) => soma + s.recebidoCentavos, 0), r.recebidoCentavos);
});

test("REQ 15: recusa período inválido", () => {
  admin();
  assert.match(relatorios.resumoFinanceiro({ de: "", ate: "" }).erro, /data inicial e a data final/);
  assert.match(relatorios.resumoFinanceiro({ de: "2026-05-02", ate: "2026-05-01" }).erro, /não pode ser depois/);
  assert.match(relatorios.resumoFinanceiro({ de: "2025-01-01", ate: "2026-12-31" }).erro, /no máximo 366 dias/);
  assert.equal(relatorios.resumoFinanceiro({ de: "2026-01-01", ate: "2027-01-01" }).ok, true);   // 366 dias: pode
});

test("REQ 15: pagamento e atendimento novos aparecem na hora (o cache é invalidado)", () => {
  admin();
  const periodo = { de: hoje(), ate: hoje() };
  const antes = relatorios.resumoFinanceiro(periodo).dados;
  assert.equal(antes.recebidoCentavos, 0);
  assert.equal(relatorios.resumoFinanceiro(periodo).dados.calculadoEm, antes.calculadoEm, "segunda consulta vem do cache");
  atenderEReceber();
  admin();
  const depois = relatorios.resumoFinanceiro(periodo).dados;
  assert.equal(depois.recebidoCentavos, 18000);
  assert.equal(depois.atendimentos, 1);
  assert.equal(depois.ticketMedioCentavos, 18000);
  assert.equal(depois.quantidadeDePagamentos, 1);
});
