"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PALAVRAS_SECRETAS,
  PALAVRAS_ACEITAS,
  LISTAS_TEMATICAS
} = require("../js/lista-palavras.js");

test("acervo possui pelo menos 500 palavras secretas", () => {
  assert.ok(
    PALAVRAS_SECRETAS.length >= 500,
    `Esperado >= 500 palavras secretas, obtido ${PALAVRAS_SECRETAS.length}`
  );
});

test("todas as palavras secretas e aceitas têm exatamente 5 letras em português", () => {
  const regex = /^[A-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÜÇ]{5}$/;
  for (const palavra of PALAVRAS_SECRETAS) {
    assert.match(palavra, regex, `Palavra secreta inválida: ${palavra}`);
  }
  for (const palavra of PALAVRAS_ACEITAS) {
    assert.match(palavra, regex, `Palavra aceita inválida: ${palavra}`);
  }
});

test("lista secreta não tem duplicatas e lista aceita é maior que a secreta", () => {
  const unicas = new Set(PALAVRAS_SECRETAS);
  assert.equal(unicas.size, PALAVRAS_SECRETAS.length);

  const aceitasSet = new Set(PALAVRAS_ACEITAS);
  for (const secreta of PALAVRAS_SECRETAS) {
    assert.ok(aceitasSet.has(secreta), `Secreta ausente nas aceitas: ${secreta}`);
  }
  assert.ok(
    PALAVRAS_ACEITAS.length > PALAVRAS_SECRETAS.length,
    `Aceitas (${PALAVRAS_ACEITAS.length}) deve ser maior que secretas (${PALAVRAS_SECRETAS.length})`
  );
});

test("listas temáticas possuem os 6 temas com pelo menos 30 palavras válidas e todas aceitas", () => {
  const idsEsperados = [
    "animais",
    "natureza",
    "lugares",
    "alimentos",
    "tecnologia",
    "programacao"
  ];
  assert.deepEqual(
    LISTAS_TEMATICAS.map((t) => t.id),
    idsEsperados
  );

  const regex = /^[A-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÜÇ]{5}$/;
  const aceitasSet = new Set(PALAVRAS_ACEITAS);

  for (const tema of LISTAS_TEMATICAS) {
    assert.ok(
      tema.palavras.length >= 30,
      `Tema ${tema.nome} tem apenas ${tema.palavras.length} palavras (mínimo 30)`
    );
    const unicas = new Set(tema.palavras);
    assert.equal(
      unicas.size,
      tema.palavras.length,
      `Tema ${tema.nome} contém palavras duplicadas`
    );
    for (const palavra of tema.palavras) {
      assert.match(palavra, regex, `Palavra inválida no tema ${tema.nome}: ${palavra}`);
      assert.ok(
        aceitasSet.has(palavra),
        `Palavra temática ausente em PALAVRAS_ACEITAS: ${palavra} (${tema.nome})`
      );
    }
  }
});
