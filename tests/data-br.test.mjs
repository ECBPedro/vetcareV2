// Testes das datas no formato brasileiro. Rodar com: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { aplicarMascara, brParaIso } from "../js/compartilhado/data-br.js";

test("máscara: coloca as barras enquanto digita e ignora o que não é número", () => {
  assert.equal(aplicarMascara("2"), "2");
  assert.equal(aplicarMascara("251"), "25/1");
  assert.equal(aplicarMascara("25122026"), "25/12/2026");
  assert.equal(aplicarMascara("25/12/2026"), "25/12/2026");
  assert.equal(aplicarMascara("25a12b2026999"), "25/12/2026");
  assert.equal(aplicarMascara(""), "");
});

test("converte dd/mm/aaaa para AAAA-MM-DD", () => {
  assert.equal(brParaIso("25/12/2026"), "2026-12-25");
  assert.equal(brParaIso(" 01/01/2026 "), "2026-01-01");
  assert.equal(brParaIso("29/02/2028"), "2028-02-29");   // ano bissexto
});

test("recusa datas que não existem ou estão no formato errado", () => {
  for (const ruim of ["31/02/2026", "29/02/2026", "00/10/2026", "10/13/2026", "2026-12-25", "25/12/26", "25/12", "", "abc", null]) {
    assert.equal(brParaIso(ruim), null, `${ruim} devia ser recusada`);
  }
});
