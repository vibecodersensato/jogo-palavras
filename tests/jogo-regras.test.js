"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { PALAVRAS_SECRETAS, PALAVRAS_ACEITAS } = require("../js/lista-palavras.js");
const {
  normalizarPalavra,
  criarConjuntoAceitas,
  validarTentativa,
  avaliarTentativa,
  atualizarEstadoTeclado,
  sortearPalavraSecreta
} = require("../js/jogo-regras.js");

const conjuntoAceitas = criarConjuntoAceitas(PALAVRAS_ACEITAS);

test("normaliza acentos e cedilha para comparação", () => {
  assert.equal(normalizarPalavra("ação"), "ACAO");
  assert.equal(normalizarPalavra("Sabiá"), "SABIA");
  assert.equal(normalizarPalavra("  coração  "), "CORACAO");
  assert.equal(normalizarPalavra("LIÇÃO"), "LICAO");
});

test("valida tentativa aceitando palavra válida e rejeitando sem gastar chance", () => {
  const ok = validarTentativa("CARRO", [], conjuntoAceitas);
  assert.equal(ok.valido, true);
  assert.equal(ok.normalizada, "CARRO");

  const acento = validarTentativa("LICAO", [], conjuntoAceitas);
  assert.equal(acento.valido, true);

  const curta = validarTentativa("CASA", [], conjuntoAceitas);
  assert.equal(curta.valido, false);
  assert.equal(curta.motivo, "incompleta");

  const fora = validarTentativa("ZZZZZ", [], conjuntoAceitas);
  assert.equal(fora.valido, false);
  assert.equal(fora.motivo, "inexistente");

  const repetida = validarTentativa("carro", ["CARRO"], conjuntoAceitas);
  assert.equal(repetida.valido, false);
  assert.equal(repetida.motivo, "repetida");
});

test("avalia letras repetidas exatamente como no exemplo CARRO vs ARARA", () => {
  const dicas = avaliarTentativa("ARARA", "CARRO");
  assert.deepEqual(dicas, [
    "outro_lugar",
    "outro_lugar",
    "nao_existe",
    "certa",
    "nao_existe"
  ]);
});

test("avalia vitória, acentos equivalentes e letras repetidas em posição exata", () => {
  assert.deepEqual(avaliarTentativa("LIMAO", "LIMÃO"), [
    "certa",
    "certa",
    "certa",
    "certa",
    "certa"
  ]);
  assert.deepEqual(avaliarTentativa("LICAO", "LIÇÃO"), [
    "certa",
    "certa",
    "certa",
    "certa",
    "certa"
  ]);
  assert.deepEqual(avaliarTentativa("ASSAR", "CASAS"), [
    "outro_lugar",
    "outro_lugar",
    "certa",
    "certa",
    "nao_existe"
  ]);
});

test("mantém sempre a melhor dica por letra no teclado", () => {
  let teclado = {};
  teclado = atualizarEstadoTeclado(teclado, "ARARA", [
    "outro_lugar",
    "outro_lugar",
    "nao_existe",
    "certa",
    "nao_existe"
  ]);
  assert.equal(teclado.A, "outro_lugar");
  assert.equal(teclado.R, "certa");

  // Nova tentativa onde R aparece errado não rebaixa R de 'certa'
  teclado = atualizarEstadoTeclado(teclado, "TERMO", [
    "nao_existe",
    "nao_existe",
    "nao_existe",
    "nao_existe",
    "nao_existe"
  ]);
  assert.equal(teclado.R, "certa");
});

test("sorteia palavra secreta válida da lista", () => {
  const sorteada = sortearPalavraSecreta(PALAVRAS_SECRETAS, 0);
  assert.equal(sorteada, PALAVRAS_SECRETAS[0]);
});
