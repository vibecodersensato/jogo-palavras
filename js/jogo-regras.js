(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.JogoRegras = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TAMANHO_PALAVRA = 5;
  const MAX_TENTATIVAS = 6;

  const PRIORIDADE_DICA = {
    nao_existe: 1,
    outro_lugar: 2,
    certa: 3
  };

  /**
   * Normaliza texto removendo acentos e cedilha, em maiúsculas.
   * @param {string} texto
   * @returns {string}
   */
  function normalizarPalavra(texto) {
    return String(texto || "")
      .trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  /**
   * Cria um Set de palavras aceitas já normalizadas para consulta rápida.
   * @param {string[]} listaAceitas
   * @returns {Set<string>}
   */
  function criarConjuntoAceitas(listaAceitas) {
    const conjunto = new Set();
    for (const palavra of listaAceitas || []) {
      conjunto.add(normalizarPalavra(palavra));
    }
    return conjunto;
  }

  /**
   * Valida uma tentativa antes de contabilizá-la.
   * @param {string} tentativa
   * @param {string[]} tentativasAnteriores
   * @param {Set<string>} conjuntoAceitas
   * @returns {{ valido: boolean, normalizada?: string, motivo?: string, mensagem?: string }}
   */
  function validarTentativa(tentativa, tentativasAnteriores, conjuntoAceitas) {
    const normalizada = normalizarPalavra(tentativa);

    if (normalizada.length !== TAMANHO_PALAVRA) {
      return {
        valido: false,
        motivo: "incompleta",
        mensagem: "Digite 5 letras."
      };
    }

    if (!conjuntoAceitas.has(normalizada)) {
      return {
        valido: false,
        motivo: "inexistente",
        mensagem: "Palavra não encontrada na lista."
      };
    }

    const jaTentada = (tentativasAnteriores || []).some(
      (anterior) => normalizarPalavra(anterior) === normalizada
    );
    if (jaTentada) {
      return {
        valido: false,
        motivo: "repetida",
        mensagem: "Você já tentou essa palavra."
      };
    }

    return {
      valido: true,
      normalizada
    };
  }

  /**
   * Avalia cada letra da tentativa contra a palavra secreta em duas passadas,
   * garantindo que letras repetidas respeitem a contagem exata da palavra secreta.
   * @param {string} tentativa
   * @param {string} palavraSecreta
   * @returns {Array<"certa" | "outro_lugar" | "nao_existe">}
   */
  function avaliarTentativa(tentativa, palavraSecreta) {
    const t = normalizarPalavra(tentativa);
    const s = normalizarPalavra(palavraSecreta);
    const resultado = new Array(TAMANHO_PALAVRA).fill("nao_existe");
    const disponiveis = {};

    for (let i = 0; i < TAMANHO_PALAVRA; i++) {
      if (t[i] === s[i]) {
        resultado[i] = "certa";
      } else {
        const letra = s[i];
        disponiveis[letra] = (disponiveis[letra] || 0) + 1;
      }
    }

    for (let i = 0; i < TAMANHO_PALAVRA; i++) {
      if (resultado[i] === "certa") {
        continue;
      }
      const letra = t[i];
      if (disponiveis[letra] > 0) {
        resultado[i] = "outro_lugar";
        disponiveis[letra] -= 1;
      }
    }

    return resultado;
  }

  /**
   * Atualiza o mapa de dicas do teclado preservando sempre a melhor dica por letra.
   * @param {Record<string, "certa" | "outro_lugar" | "nao_existe">} estadoAtual
   * @param {string} tentativa
   * @param {Array<"certa" | "outro_lugar" | "nao_existe">} avaliacao
   * @returns {Record<string, "certa" | "outro_lugar" | "nao_existe">}
   */
  function atualizarEstadoTeclado(estadoAtual, tentativa, avaliacao) {
    const proximo = Object.assign({}, estadoAtual || {});
    const t = normalizarPalavra(tentativa);

    for (let i = 0; i < TAMANHO_PALAVRA; i++) {
      const letra = t[i];
      const novaDica = avaliacao[i];
      const dicaAtual = proximo[letra];
      if (!dicaAtual || PRIORIDADE_DICA[novaDica] > PRIORIDADE_DICA[dicaAtual]) {
        proximo[letra] = novaDica;
      }
    }

    return proximo;
  }

  /**
   * Sorteia uma palavra secreta da lista.
   * @param {string[]} listaSecretas
   * @param {number} [indice]
   * @returns {string}
   */
  function sortearPalavraSecreta(listaSecretas, indice) {
    if (!Array.isArray(listaSecretas) || listaSecretas.length === 0) {
      throw new Error("Lista de palavras secretas vazia.");
    }
    const pos =
      typeof indice === "number"
        ? Math.abs(Math.floor(indice)) % listaSecretas.length
        : Math.floor(Math.random() * listaSecretas.length);
    return listaSecretas[pos];
  }

  return {
    TAMANHO_PALAVRA,
    MAX_TENTATIVAS,
    normalizarPalavra,
    criarConjuntoAceitas,
    validarTentativa,
    avaliarTentativa,
    atualizarEstadoTeclado,
    sortearPalavraSecreta
  };
});
