// Regras do módulo Prontuário e Atendimento (REQ 10 Registrar Atendimento e REQ 11 Manter Prontuário).
import { atendimentos } from "../../infraestrutura/persistencia/prontuario.repositorio.js";
import { consultarAgenda, buscarConsulta, marcarComoRealizada } from "../agendamento/index.js";   // só pela interface pública
import { buscarAnimal } from "../cadastro/index.js";
import { buscarVeterinario, buscarVeterinarioPorUsuario } from "../profissionais/index.js";
import { ErroDeNegocio, obrigatorio } from "../../compartilhado/validacao.js";
import { publicar } from "../../compartilhado/eventos.js";
import { hoje, idadeEmAnos } from "../../compartilhado/datas.js";

// AccessGuard (Etapa 1): defesa em profundidade. Além da API, o próprio módulo só atende Veterinário.
function exigirVeterinario(autor) {
  if (autor?.perfil !== "VETERINARIO") throw new ErroDeNegocio("Acesso restrito ao perfil Veterinário.");
}

function veterinarioDoAutor(autor) {
  exigirVeterinario(autor);
  const veterinario = buscarVeterinarioPorUsuario(autor.id);
  if (!veterinario || !veterinario.ativo) {
    throw new ErroDeNegocio("Seu usuário não está vinculado a um veterinário ativo. Peça ao administrador para vincular em Veterinários.");
  }
  return veterinario;
}

// Consultas de HOJE do veterinário logado que ainda não foram atendidas.
export function consultasParaAtender(autor) {
  const veterinario = veterinarioDoAutor(autor);
  return consultarAgenda({ visao: "dia", data: hoje(), veterinarioId: veterinario.id }).filter((c) => c.status === "AGENDADA");
}

// Dados da consulta e do animal para a ficha da tela.
export function detalharConsulta(consultaId, autor) {
  const veterinario = veterinarioDoAutor(autor);
  const consulta = buscarConsulta(consultaId);
  if (!consulta || consulta.veterinarioId !== veterinario.id) throw new ErroDeNegocio("Consulta não encontrada.");
  const animal = buscarAnimal(consulta.animalId);
  return {
    consulta: { id: consulta.id, data: consulta.data, hora: consulta.hora, status: consulta.status },
    animal: { id: animal.id, nome: animal.nome, especie: animal.especie, raca: animal.raca, sexo: animal.sexo, idade: idadeEmAnos(animal.nascimento), tutorNome: animal.tutorNome },
  };
}

// REQ 10
export function registrarAtendimento(dados, autor) {
  const veterinario = veterinarioDoAutor(autor);
  if (!dados.consultaId) throw new ErroDeNegocio("Selecione a consulta a atender.");
  const consulta = buscarConsulta(Number(dados.consultaId));
  if (!consulta) throw new ErroDeNegocio("Consulta não encontrada.");
  if (consulta.veterinarioId !== veterinario.id) throw new ErroDeNegocio("Esta consulta pertence a outro veterinário.");
  if (consulta.status !== "AGENDADA") throw new ErroDeNegocio("Esta consulta já foi atendida ou foi cancelada.");
  if (consulta.data > hoje()) throw new ErroDeNegocio("Não é possível atender uma consulta de data futura.");

  const registro = {
    consultaId: consulta.id, animalId: consulta.animalId, veterinarioId: veterinario.id, data: consulta.data, hora: consulta.hora,
    anamnese: obrigatorio(dados.anamnese, "a anamnese e as observações"),
    diagnostico: obrigatorio(dados.diagnostico, "o diagnóstico"),
    procedimentos: String(dados.procedimentos ?? "").trim(),
    registradoEm: new Date().toISOString(),
  };
  const salvo = atendimentos.salvar(registro);
  marcarComoRealizada(consulta.id);                                   // a consulta passa a "Realizada" na agenda
  publicar("AtendimentoRegistrado", { autor, recurso: "atendimento", recursoId: salvo.id });
  return salvo;
}

// REQ 11: histórico do animal, do mais recente para o mais antigo, com paginação.
export function consultarProntuario(animalId, autor, { pagina = 1, porPagina = 5 } = {}) {
  exigirVeterinario(autor);
  const animal = buscarAnimal(animalId);
  if (!animal) throw new ErroDeNegocio("Animal não encontrado.");

  const todos = atendimentos.listar()
    .filter((a) => a.animalId === animalId)
    .sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  const totalPaginas = Math.max(1, Math.ceil(todos.length / porPagina));
  const atual = Math.min(Math.max(1, Number(pagina) || 1), totalPaginas);
  const itens = todos.slice((atual - 1) * porPagina, atual * porPagina)
    .map((a) => ({ ...a, veterinarioNome: buscarVeterinario(a.veterinarioId)?.nome ?? "—" }));

  publicar("ProntuarioAcessado", { autor, recurso: "animal", recursoId: animalId });   // a Auditoria registra
  return { animal: { id: animal.id, nome: animal.nome }, itens, total: todos.length, pagina: atual, totalPaginas };
}

// ---- Usadas pelo módulo Prescrição (REQ 13), pela interface pública ----
export const buscarAtendimento = (id) => {
  const a = atendimentos.buscarPorId(id);
  return a ? { ...a } : null;
};

// Atendimentos do veterinário logado, do mais recente para o mais antigo (com nome do animal e do tutor).
export function atendimentosDoVeterinario(autor) {
  const veterinario = veterinarioDoAutor(autor);
  return atendimentos.listar()
    .filter((a) => a.veterinarioId === veterinario.id)
    .sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora))
    .map((a) => { const animal = buscarAnimal(a.animalId); return { id: a.id, data: a.data, hora: a.hora, diagnostico: a.diagnostico, animalNome: animal.nome, tutorNome: animal.tutorNome }; });
}
