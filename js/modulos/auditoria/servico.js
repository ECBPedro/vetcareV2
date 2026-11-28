// Auditoria: registra QUEM fez O QUÊ e QUANDO nos dados clínicos (Segurança e LGPD).
// Guarda só identificadores: nunca o conteúdo clínico (diagnóstico, anamnese etc.).
import { trilha } from "../../infraestrutura/persistencia/auditoria.repositorio.js";
import { assinar } from "../../compartilhado/eventos.js";

const EVENTOS_AUDITADOS = ["AtendimentoRegistrado", "ProntuarioAcessado"];
let iniciada = false;

function registrar({ tipo, dados, em }) {
  trilha.salvar({
    em, acao: tipo,
    usuarioId: dados.autor?.id ?? null, usuarioNome: dados.autor?.nome ?? "",
    recurso: dados.recurso, recursoId: dados.recursoId,
  });
}

// Liga a auditoria ao barramento de eventos (chamada uma vez, pela porta de entrada da API).
export function iniciarAuditoria() {
  if (iniciada) return;
  iniciada = true;
  EVENTOS_AUDITADOS.forEach((evento) => assinar(evento, registrar));
}

export const consultarTrilha = () => [...trilha.listar()].reverse();      // mais recente primeiro
