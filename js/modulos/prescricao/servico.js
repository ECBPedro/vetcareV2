// Regras do módulo Prescrição (REQ 13 Emitir Prescrição).
import { prescricoes } from "../../infraestrutura/persistencia/prescricao.repositorio.js";
import { buscarAtendimento } from "../prontuario/index.js";            // Prescrição depende do Prontuário (Etapa 1), nunca o contrário
import { buscarAnimal } from "../cadastro/index.js";
import { buscarVeterinario, buscarVeterinarioPorUsuario } from "../profissionais/index.js";
import { ErroDeNegocio, obrigatorio } from "../../compartilhado/validacao.js";
import { publicar } from "../../compartilhado/eventos.js";

const MAXIMO_DE_ITENS = 20;

function veterinarioDoAutor(autor) {
  if (autor?.perfil !== "VETERINARIO") throw new ErroDeNegocio("Acesso restrito ao perfil Veterinário.");
  const veterinario = buscarVeterinarioPorUsuario(autor.id);
  if (!veterinario || !veterinario.ativo) throw new ErroDeNegocio("Seu usuário não está vinculado a um veterinário ativo. Peça ao administrador para vincular em Veterinários.");
  return veterinario;
}

function validarItens(itens) {
  if (!Array.isArray(itens) || itens.length === 0) throw new ErroDeNegocio("Inclua pelo menos um medicamento.");
  if (itens.length > MAXIMO_DE_ITENS) throw new ErroDeNegocio(`No máximo ${MAXIMO_DE_ITENS} medicamentos por prescrição.`);
  return itens.map((item, i) => ({
    medicamento: obrigatorio(item.medicamento, `o medicamento do item ${i + 1}`),
    posologia: obrigatorio(item.posologia, `a posologia do item ${i + 1}`),
    duracao: obrigatorio(item.duracao, `a duração do item ${i + 1}`),
  }));
}

// REQ 13: uma prescrição por atendimento, emitida pelo veterinário que atendeu.
export function emitirPrescricao(dados, autor) {
  const veterinario = veterinarioDoAutor(autor);
  const atendimento = buscarAtendimento(Number(dados.atendimentoId));
  if (!atendimento) throw new ErroDeNegocio("Selecione o atendimento.");
  if (atendimento.veterinarioId !== veterinario.id) throw new ErroDeNegocio("Este atendimento foi feito por outro veterinário.");
  if (prescricoes.listar().some((p) => p.atendimentoId === atendimento.id)) throw new ErroDeNegocio("Este atendimento já possui prescrição.");

  const salva = prescricoes.salvar({
    atendimentoId: atendimento.id, veterinarioId: veterinario.id, emitidaEm: new Date().toISOString(), disponibilizadaEm: null,
    itens: validarItens(dados.itens), orientacoes: String(dados.orientacoes ?? "").trim(),
  });
  publicar("PrescricaoEmitida", { autor, recurso: "prescricao", recursoId: salva.id });
  return salva;
}

// "Enviar ao tutor": marca a prescrição como disponibilizada (o e-mail será do módulo Notificações, REQ 16).
export function disponibilizarPrescricao(id, autor) {
  const veterinario = veterinarioDoAutor(autor);
  const atual = prescricoes.buscarPorId(id);
  if (!atual || atual.veterinarioId !== veterinario.id) throw new ErroDeNegocio("Prescrição não encontrada.");
  if (atual.disponibilizadaEm) throw new ErroDeNegocio("Esta prescrição já foi disponibilizada ao tutor.");
  const salva = prescricoes.salvar({ ...atual, disponibilizadaEm: new Date().toISOString() });
  publicar("PrescricaoDisponibilizada", { autor, recurso: "prescricao", recursoId: salva.id });
  return salva;
}

export const buscarPrescricaoPorAtendimento = (atendimentoId) => prescricoes.listar().find((p) => p.atendimentoId === atendimentoId) ?? null;
export const atendimentoTemPrescricao = (atendimentoId) => Boolean(buscarPrescricaoPorAtendimento(atendimentoId));

// Dados completos para a folha de impressão.
export function detalharPrescricao(id, autor) {
  const veterinario = veterinarioDoAutor(autor);
  const p = prescricoes.buscarPorId(id);
  if (!p || p.veterinarioId !== veterinario.id) throw new ErroDeNegocio("Prescrição não encontrada.");
  const atendimento = buscarAtendimento(p.atendimentoId);
  const animal = buscarAnimal(atendimento.animalId);
  return { ...p, data: atendimento.data, animalNome: animal.nome, tutorNome: animal.tutorNome,
           veterinarioNome: buscarVeterinario(p.veterinarioId).nome, crmv: buscarVeterinario(p.veterinarioId).crmv };
}
