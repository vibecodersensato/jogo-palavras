"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { PALAVRAS_SECRETAS, LISTAS_TEMATICAS } = require("../js/lista-palavras.js");
const {
  calcularNumeroDia,
  obterPalavraDoDia,
  sortearPalavraLivre,
  criarEstatisticasIniciais,
  registrarResultadoDiario,
  gerarTextoCompartilhamento
} = require("../js/diario-e-estatisticas.js");

test("seleciona a mesma palavra do dia para a mesma data e numera a partir de 2026-12-12", () => {
  assert.equal(calcularNumeroDia("2026-12-12"), 1);
  assert.equal(calcularNumeroDia("2026-12-13"), 2);

  const p1 = obterPalavraDoDia("2026-12-13", PALAVRAS_SECRETAS);
  const p2 = obterPalavraDoDia("2026-12-13", PALAVRAS_SECRETAS);
  const p3 = obterPalavraDoDia("2026-12-14", PALAVRAS_SECRETAS);

  assert.equal(p1, p2);
  assert.ok(PALAVRAS_SECRETAS.includes(p1));
  assert.notEqual(p1, p3);
});

test("atualiza estatísticas, sequência consecutiva, quebra ao pular dia e na derrota", () => {
  let stats = criarEstatisticasIniciais();

  // Dia 1: vitória em 3 tentativas
  stats = registrarResultadoDiario(stats, { data: "2026-12-12", venceu: true, numTentativas: 3 });
  assert.equal(stats.partidas, 1);
  assert.equal(stats.vitorias, 1);
  assert.equal(stats.sequenciaAtual, 1);
  assert.equal(stats.maiorSequencia, 1);
  assert.equal(stats.distribuicao[2], 1);

  // Dia 2: vitória consecutiva em 2 tentativas
  stats = registrarResultadoDiario(stats, { data: "2026-12-13", venceu: true, numTentativas: 2 });
  assert.equal(stats.partidas, 2);
  assert.equal(stats.vitorias, 2);
  assert.equal(stats.sequenciaAtual, 2);
  assert.equal(stats.maiorSequencia, 2);

  // Dia 5 (pulou dias 3 e 4): vitória reinicia sequência atual para 1, mas mantém maior = 2
  stats = registrarResultadoDiario(stats, { data: "2026-12-16", venceu: true, numTentativas: 4 });
  assert.equal(stats.sequenciaAtual, 1);
  assert.equal(stats.maiorSequencia, 2);

  // Dia 6: derrota zera sequência atual, mantém maior = 2
  stats = registrarResultadoDiario(stats, { data: "2026-12-17", venceu: false, numTentativas: 6 });
  assert.equal(stats.partidas, 4);
  assert.equal(stats.vitorias, 3);
  assert.equal(stats.sequenciaAtual, 0);
  assert.equal(stats.maiorSequencia, 2);
});

test("gera texto compartilhável sem revelar a palavra secreta", () => {
  const textoVitoria = gerarTextoCompartilhamento({
    numeroDia: 2,
    venceu: true,
    avaliacoes: [
      ["nao_existe", "outro_lugar", "nao_existe", "certa", "nao_existe"],
      ["certa", "certa", "certa", "certa", "certa"]
    ]
  });

  assert.equal(
    textoVitoria,
    "Palavra Secreta #2 2/6\n\n⬛🟨⬛🟩⬛\n🟩🟩🟩🟩🟩"
  );

  const textoDerrota = gerarTextoCompartilhamento({
    numeroDia: 2,
    venceu: false,
    avaliacoes: [
      ["nao_existe", "nao_existe", "nao_existe", "nao_existe", "nao_existe"]
    ]
  });
  assert.ok(textoDerrota.startsWith("Palavra Secreta #2 X/6"));

  const textoLivre = gerarTextoCompartilhamento({
    modo: "livre",
    venceu: true,
    avaliacoes: [["certa", "certa", "certa", "certa", "certa"]]
  });
  assert.equal(textoLivre, "Palavra Secreta (Livre) 1/6\n\n🟩🟩🟩🟩🟩");

  const textoTematicoVitoria = gerarTextoCompartilhamento({
    modo: "livre",
    nomeTema: "Animais",
    venceu: true,
    avaliacoes: [
      ["nao_existe", "outro_lugar", "nao_existe", "certa", "nao_existe"],
      ["certa", "certa", "certa", "certa", "certa"]
    ]
  });
  assert.equal(
    textoTematicoVitoria,
    "Palavra Secreta (Livre · Animais) 2/6\n\n⬛🟨⬛🟩⬛\n🟩🟩🟩🟩🟩"
  );

  const textoTematicoDerrota = gerarTextoCompartilhamento({
    modo: "livre",
    nomeTema: "Programação",
    venceu: false,
    avaliacoes: [["nao_existe", "nao_existe", "nao_existe", "nao_existe", "nao_existe"]]
  });
  assert.equal(
    textoTematicoDerrota,
    "Palavra Secreta (Livre · Programação) X/6\n\n⬛⬛⬛⬛⬛"
  );
});

test("sorteia palavra livre evitando a palavra do dia e a anterior", () => {
  const miniLista = ["CARRO", "TERRA", "LIVRO"];
  for (let i = 0; i < 20; i++) {
    const escolhida = sortearPalavraLivre(miniLista, "CARRO", "TERRA");
    assert.equal(escolhida, "LIVRO");
  }
});

test("sorteia palavra dentro de uma lista temática sem repetir a anterior", () => {
  const temaProg = LISTAS_TEMATICAS.find((t) => t.id === "programacao");
  assert.ok(temaProg);
  const anterior = temaProg.palavras[0];
  for (let i = 0; i < 30; i++) {
    const sorteada = sortearPalavraLivre(temaProg.palavras, "", anterior);
    assert.ok(temaProg.palavras.includes(sorteada));
    assert.notEqual(sorteada, anterior);
  }
});
