// Tela "Vacinação" (REQ 12). Só conversa com controllers.
import { montarLayout } from "./layout.js";
import { criar, mostrarAviso, preencherSelect } from "./dom.js";
import { registrarVacina, consultarCarteira } from "../api/controllers/vacinacao.controller.js";
import { listarAnimais } from "../api/controllers/cadastro.controller.js";
import { paraBR } from "../compartilhado/datas.js";

const sessao = montarLayout();
if (sessao) iniciar();

function iniciar() {
  const aviso = document.querySelector("#aviso");
  const selectAnimal = document.querySelector("#animal");
  const form = document.querySelector("#form-vacina");
  const animais = listarAnimais({}).dados ?? [];
  preencherSelect(selectAnimal, animais.map((a) => ({ valor: a.id, texto: `${a.nome} (${a.tutorNome})` })), "Selecione");
  form.aplicacao.max = new Date().toISOString().slice(0, 10);

  function desenhar() {
    const corpo = document.querySelector("#lista");
    corpo.replaceChildren();
    const animal = animais.find((a) => String(a.id) === selectAnimal.value);
    document.querySelector("#subtitulo").textContent = animal ? `${animal.nome} · carteira de vacinação` : "Escolha o animal para ver a carteira de vacinação.";
    if (!animal) return;
    const resposta = consultarCarteira(animal.id);
    if (!resposta.ok) { mostrarAviso(aviso, resposta.erro, "erro"); return; }
    if (!resposta.dados.length) { corpo.append(criar("tr", {}, [criar("td", { texto: "Nenhuma vacina registrada para este animal.", colspan: "3" })])); return; }
    resposta.dados.forEach((v) => corpo.append(criar("tr", {}, [
      criar("td", { texto: v.tipo }), criar("td", { texto: paraBR(v.aplicacao) }),
      criar("td", {}, [
        criar("span", { texto: v.proximaDose ? paraBR(v.proximaDose) : "—" }),
        ...(v.vencida ? [criar("span", { texto: "Vencida", class: "selo cancelada", style: "margin-left:8px" })] : []),
      ]),
    ])));
  }

  selectAnimal.addEventListener("change", () => { mostrarAviso(aviso, ""); desenhar(); });
  form.addEventListener("reset", () => mostrarAviso(aviso, ""));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const resposta = registrarVacina({ animalId: selectAnimal.value, ...Object.fromEntries(new FormData(form)) });
    if (resposta.ok) { form.reset(); desenhar(); }
    mostrarAviso(aviso, resposta.ok ? "Vacina registrada na carteira." : resposta.erro, resposta.ok ? "sucesso" : "erro");
  });
  desenhar();
}
