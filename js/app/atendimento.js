// Tela "Atendimento" (REQ 10) com a aba "Histórico" (REQ 11). Só conversa com controllers.
import { montarLayout } from "./layout.js";
import { criar, mostrarAviso, preencherSelect } from "./dom.js";
import { consultasParaAtender, detalharConsulta, registrarAtendimento, consultarProntuario } from "../api/controllers/prontuario.controller.js";
import { listarAnimais } from "../api/controllers/cadastro.controller.js";
import { paraBR } from "../compartilhado/datas.js";

const sessao = montarLayout();
if (sessao) iniciar();

function iniciar() {
  const aviso = document.querySelector("#aviso");
  const selectConsulta = document.querySelector("#consulta");
  const selectAnimal = document.querySelector("#animal");
  const form = document.querySelector("#form-atendimento");
  const painelHistorico = document.querySelector("#painel-historico");
  let aba = "atendimento";

  function mensagem(resposta, ok) {
    mostrarAviso(aviso, resposta.ok ? ok : resposta.erro, resposta.ok ? "sucesso" : "erro");
    return resposta.ok;
  }

  // ---------- consultas a atender ----------
  function carregarConsultas(selecionar = "") {
    const resposta = consultasParaAtender();
    const lista = resposta.dados ?? [];
    if (!resposta.ok) mostrarAviso(aviso, resposta.erro, "alerta");
    preencherSelect(selectConsulta, lista.map((c) => ({ valor: c.id, texto: `${c.hora} · ${c.animalNome} · ${c.tutorNome}` })),
      lista.length ? "Selecione a consulta" : "Nenhuma consulta pendente hoje");
    if (selecionar && lista.some((c) => String(c.id) === String(selecionar))) selectConsulta.value = String(selecionar);
    aoEscolherConsulta();
  }

  function aoEscolherConsulta() {
    const ficha = document.querySelector("#ficha");
    if (!selectConsulta.value) { ficha.hidden = true; return; }
    const resposta = detalharConsulta(selectConsulta.value);
    if (!resposta.ok) { ficha.hidden = true; mostrarAviso(aviso, resposta.erro, "erro"); return; }
    const { consulta, animal } = resposta.dados;
    document.querySelector("#f-iniciais").textContent = animal.nome.slice(0, 2).toUpperCase();
    document.querySelector("#f-nome").textContent = animal.nome;
    document.querySelector("#f-detalhes").textContent =
      `${animal.especie} · ${animal.raca} · ${animal.sexo} · ${animal.idade} ${animal.idade === 1 ? "ano" : "anos"} · Tutor: ${animal.tutorNome}`;
    document.querySelector("#f-consulta").textContent = `Consulta ${consulta.hora}`;
    ficha.hidden = false;
    selectAnimal.value = String(animal.id);
    if (aba === "historico") desenharHistorico(1);
  }

  // ---------- histórico (REQ 11) ----------
  function desenharHistorico(pagina = 1) {
    const linha = document.querySelector("#linha-do-tempo");
    const paginacao = document.querySelector("#paginacao");
    linha.replaceChildren(); paginacao.replaceChildren();
    if (!selectAnimal.value) { linha.append(criar("p", { texto: "Escolha um animal.", class: "subtitulo" })); return; }
    const resposta = consultarProntuario(selectAnimal.value, { pagina });
    if (!resposta.ok) { mostrarAviso(aviso, resposta.erro, "erro"); return; }
    const { itens, pagina: atual, totalPaginas } = resposta.dados;
    if (!itens.length) linha.append(criar("p", { texto: "Este animal ainda não tem atendimentos registrados.", class: "subtitulo" }));

    itens.forEach((a) => {
      const detalhe = criar("dl", { class: "detalhe", hidden: "hidden" }, [
        criar("dt", { texto: "Anamnese" }), criar("dd", { texto: a.anamnese }),
        criar("dt", { texto: "Procedimentos" }), criar("dd", { texto: a.procedimentos || "—" }),
        criar("dt", { texto: "Prescrição" }),
        criar("dd", {}, a.prescricao
          ? [...a.prescricao.itens.map((i) => criar("div", { texto: `${i.medicamento} — ${i.posologia} (${i.duracao})` })),
             ...(a.prescricao.orientacoes ? [criar("div", { texto: `Orientações: ${a.prescricao.orientacoes}`, class: "subtitulo", style: "margin:4px 0 0" })] : [])]
          : [criar("span", { texto: "—" })]),
      ]);
      const botao = criar("button", { texto: "Abrir", type: "button", class: "botao secundario pequeno", onclick: () => {
        detalhe.hidden = !detalhe.hidden; botao.textContent = detalhe.hidden ? "Abrir" : "Fechar";
      } });
      linha.append(criar("div", { class: "cartao registro" }, [
        criar("div", { class: "cabeca-registro" }, [
          criar("span", { class: "marcador" }), criar("span", { texto: paraBR(a.data), class: "data" }),
          criar("div", { class: "resumo-registro" }, [
            criar("div", { texto: a.diagnostico, style: "font-weight:500" }),
            criar("div", { texto: `${a.veterinarioNome} · ${a.hora}${a.prescricao ? " · prescrição anexada" : ""}`, class: "subtitulo", style: "margin:0;font-size:.85rem" }),
          ]), botao,
        ]), detalhe,
      ]));
    });

    const anterior = criar("button", { texto: "‹ Anterior", type: "button", onclick: () => desenharHistorico(atual - 1) });
    const proxima = criar("button", { texto: "Próxima ›", type: "button", onclick: () => desenharHistorico(atual + 1) });
    if (atual <= 1) anterior.disabled = true;
    if (atual >= totalPaginas) proxima.disabled = true;
    paginacao.append(anterior);
    for (let n = 1; n <= totalPaginas; n++) {
      paginacao.append(criar("button", { texto: String(n), type: "button", class: n === atual ? "atual" : "", onclick: () => desenharHistorico(n) }));
    }
    paginacao.append(proxima);
  }

  function trocarAba(nova) {
    aba = nova;
    document.querySelectorAll(".aba").forEach((b) => b.classList.toggle("ativa", b.dataset.aba === aba));
    form.hidden = aba !== "atendimento";
    painelHistorico.hidden = aba !== "historico";
    mostrarAviso(aviso, "");
    if (aba === "historico") desenharHistorico(1);
  }

  // ---------- eventos ----------
  document.querySelectorAll(".aba").forEach((b) => b.addEventListener("click", () => trocarAba(b.dataset.aba)));
  selectConsulta.addEventListener("change", () => { mostrarAviso(aviso, ""); aoEscolherConsulta(); });
  selectAnimal.addEventListener("change", () => desenharHistorico(1));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const resposta = registrarAtendimento({ consultaId: selectConsulta.value, ...Object.fromEntries(new FormData(form)) });
    if (resposta.ok) { form.reset(); carregarConsultas(); }              // a consulta atendida sai da lista
    mensagem(resposta, "Atendimento registrado. A consulta passou a constar como realizada.");
  });

  const animais = listarAnimais({}).dados ?? [];
  preencherSelect(selectAnimal, animais.map((a) => ({ valor: a.id, texto: `${a.nome} (${a.tutorNome})` })), "Selecione");
  carregarConsultas(new URLSearchParams(window.location.search).get("consulta") ?? "");
}
