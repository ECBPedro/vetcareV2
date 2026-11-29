// Tela "Emitir prescrição" (REQ 13). Só conversa com controllers.
import { montarLayout } from "./layout.js";
import { criar, mostrarAviso, preencherSelect } from "./dom.js";
import { atendimentosParaPrescrever, emitirPrescricao, disponibilizarPrescricao, detalharPrescricao } from "../api/controllers/prescricao.controller.js";
import { paraBR } from "../compartilhado/datas.js";

const sessao = montarLayout();
if (sessao) iniciar();

function iniciar() {
  const aviso = document.querySelector("#aviso");
  const selectAtendimento = document.querySelector("#atendimento");
  const form = document.querySelector("#form-prescricao");
  const corpoItens = document.querySelector("#itens");
  const folha = document.querySelector("#folha");
  const botaoEnviar = document.querySelector("#enviar");
  let atendimentos = [];
  let emitida = null;                                          // prescrição acabada de emitir

  function mensagem(texto, tipo) { mostrarAviso(aviso, texto, tipo); }

  // ---------- itens (medicamentos) ----------
  function novaLinha(valores = {}) {
    const campo = (nome, placeholder) => criar("td", {}, [criar("input", { name: nome, placeholder, value: valores[nome] ?? "" })]);
    const linha = criar("tr", {}, [
      campo("medicamento", "Metronidazol 250 mg"), campo("posologia", "1 comprimido a cada 12 horas"), campo("duracao", "5 dias"),
      criar("td", {}, [criar("button", { texto: "Remover", type: "button", class: "botao perigo pequeno", onclick: () => { linha.remove(); atualizarRemover(); } })]),
    ]);
    corpoItens.append(linha);
    atualizarRemover();
  }

  function atualizarRemover() {                                // sempre fica pelo menos uma linha
    const botoes = corpoItens.querySelectorAll("button");
    botoes.forEach((b) => { b.hidden = botoes.length === 1; });
  }

  const lerItens = () => [...corpoItens.querySelectorAll("tr")].map((tr) => ({
    medicamento: tr.querySelector("[name=medicamento]").value, posologia: tr.querySelector("[name=posologia]").value, duracao: tr.querySelector("[name=duracao]").value,
  }));

  // ---------- atendimentos ----------
  function carregarAtendimentos() {
    const resposta = atendimentosParaPrescrever();
    atendimentos = resposta.dados ?? [];
    if (!resposta.ok) mensagem(resposta.erro, "alerta");
    preencherSelect(selectAtendimento, atendimentos.map((a) => ({ valor: a.id, texto: `${paraBR(a.data)} ${a.hora} · ${a.animalNome} · ${a.diagnostico}` })),
      atendimentos.length ? "Selecione o atendimento" : "Nenhum atendimento sem prescrição");
    escolheuAtendimento();
  }

  function escolheuAtendimento() {
    const a = atendimentos.find((x) => String(x.id) === selectAtendimento.value);
    if (a) document.querySelector("#subtitulo").textContent = `Atendimento ${paraBR(a.data)} · ${a.animalNome} · ${a.tutorNome}`;
    else if (!emitida) document.querySelector("#subtitulo").textContent = "Escolha o atendimento.";
  }

  function bloquear(bloqueado) {
    form.querySelectorAll("input, textarea").forEach((c) => { c.disabled = bloqueado; });
    document.querySelector("#adicionar").disabled = bloqueado;
    corpoItens.querySelectorAll("button").forEach((b) => { b.disabled = bloqueado; });
    document.querySelector("#emitir").disabled = bloqueado;
  }

  function limpar() {
    emitida = null;
    corpoItens.replaceChildren(); novaLinha();
    form.orientacoes.value = "";
    bloquear(false);
    botaoEnviar.disabled = true;
    folha.hidden = true;
    mensagem("", "erro");
    carregarAtendimentos();
  }

  function mostrarFolha(dados) {
    document.querySelector("#fl-data").textContent = `Emitida em ${paraBR(new Date().toISOString().slice(0, 10))}`;
    document.querySelector("#fl-paciente").textContent = `Paciente: ${dados.animalNome} · Tutor: ${dados.tutorNome} · Atendimento de ${paraBR(dados.data)}`;
    document.querySelector("#fl-itens").replaceChildren(...dados.itens.map((i) => criar("tr", {}, [criar("td", { texto: i.medicamento }), criar("td", { texto: i.posologia }), criar("td", { texto: i.duracao })])));
    document.querySelector("#fl-orientacoes").textContent = dados.orientacoes ? `Orientações: ${dados.orientacoes}` : "";
    document.querySelector("#fl-veterinario").textContent = `${dados.veterinarioNome} · CRMV ${dados.crmv}`;
    folha.hidden = false;
  }

  // ---------- eventos ----------
  document.querySelector("#adicionar").addEventListener("click", () => novaLinha());
  document.querySelector("#cancelar").addEventListener("click", limpar);
  document.querySelector("#imprimir").addEventListener("click", () => window.print());
  selectAtendimento.addEventListener("change", escolheuAtendimento);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const resposta = emitirPrescricao({ atendimentoId: selectAtendimento.value, itens: lerItens(), orientacoes: form.orientacoes.value });
    if (!resposta.ok) { mensagem(resposta.erro, "erro"); return; }
    emitida = resposta.dados;
    const detalhe = detalharPrescricao(emitida.id);
    bloquear(true);
    botaoEnviar.disabled = false;
    if (detalhe.ok) mostrarFolha(detalhe.dados);
    carregarAtendimentos();                                    // o atendimento prescrito sai da lista
    mensagem("Prescrição emitida. Use \"Enviar ao tutor\" para disponibilizá-la ou imprima a folha.", "sucesso");
  });

  botaoEnviar.addEventListener("click", () => {
    const resposta = disponibilizarPrescricao(emitida.id);
    if (resposta.ok) botaoEnviar.disabled = true;
    mensagem(resposta.ok ? "Prescrição disponibilizada ao tutor (pronta para entrega impressa; o e-mail depende do REQ 16)." : resposta.erro, resposta.ok ? "sucesso" : "erro");
  });

  novaLinha();
  carregarAtendimentos();
}
