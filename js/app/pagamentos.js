// Tela "Registro de pagamento" (REQ 14). Só conversa com controllers.
import { montarLayout } from "./layout.js";
import { criar, mostrarAviso, preencherSelect } from "./dom.js";
import { consultasParaReceber, registrarPagamento, ultimosPagamentos } from "../api/controllers/financeiro.controller.js";
import { paraBR, hoje } from "../compartilhado/datas.js";
import { formatarReais } from "../compartilhado/dinheiro.js";

const sessao = montarLayout();
if (sessao) iniciar();

function iniciar() {
  const aviso = document.querySelector("#aviso");
  const form = document.querySelector("#form-pagamento");
  let consultas = [];

  const comoTexto = (centavos) => (centavos / 100).toFixed(2).replace(".", ",");

  function mostrarTotal() {
    const c = consultas.find((x) => String(x.id) === form.consulta.value);
    document.querySelector("#total").textContent = formatarReais(c ? c.saldo : 0);
    if (c) form.valor.value = comoTexto(c.saldo);                      // sugere o saldo; dá para digitar um valor menor
  }

  function ajustarParcelas() {                                         // só o cartão de crédito parcela
    const credito = form.forma.value === "Cartão de crédito";
    form.parcelas.disabled = !credito;
    if (!credito) form.parcelas.value = "1";
  }

  function carregarConsultas() {
    const resposta = consultasParaReceber();
    consultas = resposta.dados ?? [];
    if (!resposta.ok) mostrarAviso(aviso, resposta.erro, "erro");
    preencherSelect(form.consulta, consultas.map((c) => ({ valor: c.id, texto: `${paraBR(c.data)} ${c.hora} · ${c.animalNome} · ${c.tutorNome}` })),
      consultas.length ? "Selecione a consulta" : "Nenhuma consulta com saldo a receber");
    mostrarTotal();
  }

  function carregarUltimos() {
    const lista = ultimosPagamentos(5).dados ?? [];
    document.querySelector("#ultimos").replaceChildren(...lista.flatMap((p) => [
      criar("dt", { texto: `${p.animalNome} · ${paraBR(p.data)}` }), criar("dd", { texto: formatarReais(p.valorCentavos) }),
    ]));
  }

  function reiniciar() {
    form.reset();
    form.data.value = hoje();
    ajustarParcelas();
    carregarConsultas();
  }

  form.data.max = hoje();
  form.consulta.addEventListener("change", () => { mostrarAviso(aviso, ""); mostrarTotal(); });
  form.forma.addEventListener("change", ajustarParcelas);
  document.querySelector("#cancelar").addEventListener("click", () => { reiniciar(); mostrarAviso(aviso, ""); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const resposta = registrarPagamento(Object.fromEntries(new FormData(form)));
    if (resposta.ok) { reiniciar(); carregarUltimos(); }
    mostrarAviso(aviso, resposta.ok ? "Pagamento registrado." : resposta.erro, resposta.ok ? "sucesso" : "erro");
  });

  reiniciar();
  carregarUltimos();
}
