// Testes do REQ 10 (Registrar Atendimento), REQ 11 (Manter Prontuário) e da Auditoria. Rodar com: node --test
import "./preparar-ambiente.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { login } from "../js/api/controllers/auth.controller.js";
import { salvar } from "../js/infraestrutura/persistencia/armazenamento.js";
import * as prontuario from "../js/api/controllers/prontuario.controller.js";
import * as agenda from "../js/api/controllers/agendamento.controller.js";
import * as auditoria from "../js/api/controllers/auditoria.controller.js";
import * as vets from "../js/api/controllers/profissionais.controller.js";
import { consultas } from "../js/infraestrutura/persistencia/agendamento.repositorio.js";
import { somarDias, hoje } from "../js/compartilhado/datas.js";

const entrar = (email, senha) => salvar("token", login({ email, senha }).token);
const paulo = () => entrar("paulo.reis@clinica.com", "vet12345");
const dados = { anamnese: "Tutor relata apatia há 2 dias.", diagnostico: "Gastroenterite leve", procedimentos: "Hidratação" };

test.beforeEach(() => { localStorage.clear(); });

test("REQ 10: só o veterinário atende; recepcionista e administrador recebem 403", () => {
  entrar("ana.souza@clinica.com", "recep123");
  assert.equal(prontuario.registrarAtendimento({ consultaId: 1, ...dados }).codigo, 403);
  assert.equal(prontuario.consultarProntuario(1).codigo, 403);
  entrar("carlos.silva@clinica.com", "admin123");
  assert.equal(prontuario.registrarAtendimento({ consultaId: 1, ...dados }).codigo, 403);
});

test("REQ 10: veterinário sem vínculo ao cadastro de veterinários não atende", () => {
  entrar("marta.nunes@clinica.com", "vet12345");            // usuário da Marta ainda não está vinculado
  assert.match(prontuario.consultasParaAtender().erro, /não está vinculado/);
  entrar("carlos.silva@clinica.com", "admin123");
  assert.equal(vets.salvarVeterinario({ id: 2, nome: "Dra. Marta Nunes", crmv: "BA-00002", especialidade: "Dermatologia", telefone: "71988880000", usuarioId: 4 }).ok, true);
  entrar("marta.nunes@clinica.com", "vet12345");
  assert.equal(prontuario.consultasParaAtender().ok, true);   // depois do vínculo (REQ 06) ela atende
});

test("REQ 10: lista só as consultas de hoje do próprio veterinário, ainda não atendidas", () => {
  paulo();
  const lista = prontuario.consultasParaAtender().dados;
  assert.deepEqual(lista.map((c) => c.animalNome), ["Thor", "Bob"]);
});

test("REQ 10: registra o atendimento, a consulta vira Realizada e não atende duas vezes", () => {
  paulo();
  const r = prontuario.registrarAtendimento({ consultaId: 1, ...dados });
  assert.equal(r.ok, true);
  const dia = agenda.consultarAgenda({ visao: "dia", data: hoje() }).dados;
  assert.equal(dia.find((c) => c.id === 1).status, "REALIZADA");
  assert.equal(prontuario.registrarAtendimento({ consultaId: 1, ...dados }).erro, "Esta consulta já foi atendida ou foi cancelada.");
  assert.deepEqual(prontuario.consultasParaAtender().dados.map((c) => c.animalNome), ["Bob"]);
});

test("REQ 10: validações (campos obrigatórios, consulta de outro veterinário, data futura, cancelada)", () => {
  paulo();
  assert.equal(prontuario.registrarAtendimento({ consultaId: 1, ...dados, diagnostico: "" }).erro, "Informe o diagnóstico.");
  assert.equal(prontuario.registrarAtendimento({ consultaId: 1, ...dados, anamnese: " " }).erro, "Informe a anamnese e as observações.");
  assert.equal(prontuario.registrarAtendimento({ ...dados }).erro, "Selecione a consulta a atender.");
  assert.equal(prontuario.registrarAtendimento({ consultaId: 2, ...dados }).erro, "Esta consulta pertence a outro veterinário.");   // consulta da Dra. Marta
  assert.equal(prontuario.registrarAtendimento({ consultaId: 4, ...dados }).ok, false);
  entrar("ana.souza@clinica.com", "recep123");
  const futura = agenda.agendarConsulta({ animalId: 1, veterinarioId: 1, data: somarDias(hoje(), 1), hora: "09:00" }).dados;
  paulo();
  assert.equal(prontuario.registrarAtendimento({ consultaId: futura.id, ...dados }).erro, "Não é possível atender uma consulta de data futura.");
});

test("REQ 10: consulta já realizada continua ocupando o horário (não pode ser reagendado)", () => {
  entrar("ana.souza@clinica.com", "recep123");
  const dia = somarDias(hoje(), 1);
  const c = agenda.agendarConsulta({ animalId: 1, veterinarioId: 1, data: dia, hora: "11:00" }).dados;
  consultas.salvar({ ...consultas.buscarPorId(c.id), status: "REALIZADA" });
  assert.equal(agenda.agendarConsulta({ animalId: 3, veterinarioId: 1, data: dia, hora: "11:00" }).erro, "Este horário já está ocupado para o veterinário.");
  assert.equal(agenda.cancelarConsulta(c.id).erro, "Só é possível cancelar consultas agendadas.");
});

test("REQ 11: histórico do animal, do mais recente para o mais antigo, com paginação", () => {
  paulo();
  const h = prontuario.consultarProntuario(1).dados;                  // Thor
  assert.equal(h.total, 2);
  assert.deepEqual(h.itens.map((i) => i.diagnostico), ["Consulta de rotina", "Otite externa"]);
  assert.equal(h.itens[0].veterinarioNome, "Dra. Marta Nunes");
  const p1 = prontuario.consultarProntuario(1, { pagina: 1, porPagina: 1 }).dados;
  const p2 = prontuario.consultarProntuario(1, { pagina: 2, porPagina: 1 }).dados;
  assert.equal(p1.totalPaginas, 2);
  assert.equal(p1.itens[0].diagnostico, "Consulta de rotina");
  assert.equal(p2.itens[0].diagnostico, "Otite externa");
  prontuario.registrarAtendimento({ consultaId: 1, ...dados });         // novo atendimento de hoje vem primeiro
  assert.equal(prontuario.consultarProntuario(1).dados.itens[0].diagnostico, "Gastroenterite leve");
  assert.equal(prontuario.consultarProntuario(999).ok, false);
});

test("Auditoria: acessos e atendimentos ficam registrados, sem conteúdo clínico; só o administrador consulta", () => {
  paulo();
  prontuario.consultarProntuario(1);
  prontuario.registrarAtendimento({ consultaId: 1, ...dados });
  entrar("carlos.silva@clinica.com", "admin123");
  const trilha = auditoria.consultarTrilha().dados;
  assert.deepEqual(trilha.map((t) => t.acao), ["AtendimentoRegistrado", "ProntuarioAcessado"]);   // mais recente primeiro
  assert.equal(trilha[0].usuarioNome, "Dr. Paulo Reis");
  assert.ok(trilha.every((t) => !("anamnese" in t) && !("diagnostico" in t)));
  entrar("ana.souza@clinica.com", "recep123");
  assert.equal(auditoria.consultarTrilha().codigo, 403);
});
