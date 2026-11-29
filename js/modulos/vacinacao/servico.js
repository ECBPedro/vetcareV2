// Regras do módulo Vacinação (REQ 12 Registrar Vacinação).
import { vacinas } from "../../infraestrutura/persistencia/vacinacao.repositorio.js";
import { buscarAnimal } from "../cadastro/index.js";
import { ErroDeNegocio } from "../../compartilhado/validacao.js";
import { publicar } from "../../compartilhado/eventos.js";
import { hoje } from "../../compartilhado/datas.js";

export const TIPOS_DE_VACINA = ["V8", "V10 (múltipla)", "Antirrábica", "Gripe canina", "Leishmaniose", "Giárdia", "Tríplice felina", "Quádrupla felina", "Outra"];
const ehData = (texto) => /^\d{4}-\d{2}-\d{2}$/.test(String(texto ?? ""));

function exigirVeterinario(autor) {
  if (autor?.perfil !== "VETERINARIO") throw new ErroDeNegocio("Acesso restrito ao perfil Veterinário.");
}

export function registrarVacina(dados, autor) {
  exigirVeterinario(autor);
  const animal = buscarAnimal(Number(dados.animalId));
  if (!animal || !animal.ativo) throw new ErroDeNegocio("Selecione um animal ativo.");
  if (!TIPOS_DE_VACINA.includes(dados.tipo)) throw new ErroDeNegocio("Escolha o tipo da vacina.");
  if (!ehData(dados.aplicacao)) throw new ErroDeNegocio("Informe a data de aplicação.");
  if (dados.aplicacao > hoje()) throw new ErroDeNegocio("A data de aplicação não pode ser futura.");
  if (dados.aplicacao < animal.nascimento) throw new ErroDeNegocio("A aplicação não pode ser anterior ao nascimento do animal.");

  let proximaDose = null;                                          // opcional: nem toda vacina tem reforço
  if (dados.proximaDose) {
    if (!ehData(dados.proximaDose)) throw new ErroDeNegocio("Data da próxima dose inválida.");
    if (dados.proximaDose <= dados.aplicacao) throw new ErroDeNegocio("A próxima dose deve ser depois da data de aplicação.");
    proximaDose = dados.proximaDose;
  }
  const salva = vacinas.salvar({ animalId: animal.id, tipo: dados.tipo, aplicacao: dados.aplicacao, proximaDose, registradoPor: autor.nome });
  publicar("VacinaRegistrada", { autor, recurso: "vacina", recursoId: salva.id, animalId: animal.id });   // o módulo Notificações (REQ 16) assinará depois
  return salva;
}

// Carteira do animal: da aplicação mais recente para a mais antiga; "vencida" = próxima dose já passou.
export function consultarCarteira(animalId, autor) {
  exigirVeterinario(autor);
  const animal = buscarAnimal(animalId);
  if (!animal) throw new ErroDeNegocio("Animal não encontrado.");
  return vacinas.listar()
    .filter((v) => v.animalId === animalId)
    .sort((a, b) => b.aplicacao.localeCompare(a.aplicacao))
    .map((v) => ({ ...v, vencida: Boolean(v.proximaDose) && v.proximaDose < hoje() }));
}
