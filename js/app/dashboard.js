// Tela "Dashboard financeiro" (REQ 15). Só conversa com o controller.
import { montarLayout } from "./layout.js";
import { criar, mostrarAviso } from "./dom.js";
import { resumoFinanceiro } from "../api/controllers/relatorios.controller.js";
import { hoje, somarDias, paraBR } from "../compartilhado/datas.js";
import { aplicarMascara, brParaIso } from "../compartilhado/data-br.js";
import { formatarReais } from "../compartilhado/dinheiro.js";

const ALTURA_MAXIMA_DA_BARRA = 160;   // em pixels

// Atalhos de período: devolvem [data inicial, data final] no formato AAAA-MM-DD.
const ATALHOS = {
  "30dias": () => [somarDias(hoje(), -29), hoje()],
  "mes": () => [`${hoje().slice(0, 7)}-01`, hoje()],
  "ano": () => [`${hoje().slice(0, 4)}-01-01`, hoje()],
};

const sessao = montarLayout();
if (sessao) iniciar();

function iniciar() {
  const form = document.querySelector("#form-periodo");
  const aviso = document.querySelector("#aviso");
  const campo = (nome) => form.elements[nome];

  function desenhar(r) {
    document.querySelector("#subtitulo").textContent = `${paraBR(r.de)} a ${paraBR(r.ate)}`;
    document.querySelector("#recebido").textContent = formatarReais(r.recebidoCentavos);
    document.querySelector("#atendimentos").textContent = String(r.atendimentos);
    document.querySelector("#ticket").textContent = formatarReais(r.ticketMedioCentavos);

    const minutos = Math.floor((Date.now() - new Date(r.calculadoEm).getTime()) / 60000);
    document.querySelector("#atualizado").textContent = minutos < 1 ? "Atualizado agora" : `Atualizado há ${minutos} min`;

    const maior = Math.max(0, ...r.semanas.map((s) => s.recebidoCentavos));
    document.querySelector("#grafico").replaceChildren(...r.semanas.map((s, i) => criar("div",
      { classe: "coluna-barra", title: `${paraBR(s.inicio)} a ${paraBR(s.fim)}: ${formatarReais(s.recebidoCentavos)}` }, [
        criar("span", { classe: "valor-barra", texto: s.recebidoCentavos ? formatarReais(s.recebidoCentavos) : "" }),
        criar("div", { classe: "barra", style: `height:${maior ? Math.max(2, Math.round((s.recebidoCentavos / maior) * ALTURA_MAXIMA_DA_BARRA)) : 2}px` }),
        criar("span", { classe: "rotulo-barra", texto: `S${i + 1}` }),
      ])));
    document.querySelector("#grafico-vazio").hidden = maior > 0;
  }

  function carregar() {
    const de = brParaIso(campo("de").value);
    const ate = brParaIso(campo("ate").value);
    if (!de || !ate) { mostrarAviso(aviso, "Digite as datas no formato dd/mm/aaaa, por exemplo 31/12/2026.", "erro"); return; }
    const resposta = resumoFinanceiro({ de, ate });
    if (!resposta.ok) { mostrarAviso(aviso, resposta.erro, "erro"); return; }
    mostrarAviso(aviso, "");
    desenhar(resposta.dados);
  }

  function usarPeriodo([de, ate]) {
    campo("de").value = paraBR(de);
    campo("ate").value = paraBR(ate);
    carregar();
  }

  // Enquanto a pessoa digita, as barras (/) entram sozinhas.
  for (const nome of ["de", "ate"]) campo(nome).addEventListener("input", () => { campo(nome).value = aplicarMascara(campo(nome).value); });

  for (const botao of document.querySelectorAll("[data-periodo]")) {
    botao.addEventListener("click", () => usarPeriodo(ATALHOS[botao.getAttribute("data-periodo")]()));
  }

  form.addEventListener("submit", (e) => { e.preventDefault(); carregar(); });

  usarPeriodo(ATALHOS.ano());   // começa mostrando o ano atual
}
