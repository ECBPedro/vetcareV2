// Padrão de todos os controllers: autoriza -> executa o módulo -> devolve { ok, dados } ou { ok:false, erro }.
import { autorizar } from "./seguranca/autorizacao.js";
import { ErroDeNegocio } from "../compartilhado/validacao.js";
import { iniciarAuditoria } from "../modulos/auditoria/index.js";

iniciarAuditoria();   // toda chamada passa por aqui, então a trilha de auditoria está sempre ligada

export function executar(acao, funcao) {
  const autorizacao = autorizar(acao);
  if (!autorizacao.ok) return autorizacao;
  try {
    return { ok: true, dados: funcao(autorizacao.sessao) };
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) return { ok: false, codigo: 422, erro: erro.message };
    throw erro;                                  // erro inesperado: não esconder
  }
}
