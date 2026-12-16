(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.DiarioEstatisticas = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DATA_BASE = "2026-12-12";

  const EMOJIS_DICA = {
    certa: "🟩",
    outro_lugar: "🟨",
    nao_existe: "⬛"
  };

  /**
   * Formata uma data no fuso local como AAAA-MM-DD.
   * @param {Date} [agora]
   * @returns {string}
   */
  function obterDataLocalFormatada(agora) {
    const d = agora instanceof Date ? agora : new Date();
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }

  function paraUtcDia(dataStr) {
    const partes = String(dataStr || "").split("-").map(Number);
    if (partes.length !== 3 || partes.some((n) => Number.isNaN(n))) {
      return null;
    }
    return Date.UTC(partes[0], partes[1] - 1, partes[2]);
  }

  /**
   * Calcula diferença inteira em dias entre duas datas AAAA-MM-DD.
   * @param {string} dataInicialStr
   * @param {string} dataFinalStr
   * @returns {number}
   */
  function diferencaDias(dataInicialStr, dataFinalStr) {
    const inicio = paraUtcDia(dataInicialStr);
    const fim = paraUtcDia(dataFinalStr);
    if (inicio === null || fim === null) {
      return 0;
    }
    return Math.round((fim - inicio) / 86400000);
  }

  /**
   * Calcula o número sequencial da palavra do dia (#1 em 2026-12-12).
   * @param {string} dataStr
   * @returns {number}
   */
  function calcularNumeroDia(dataStr) {
    const diff = diferencaDias(DATA_BASE, dataStr);
    return diff >= 0 ? diff + 1 : 1;
  }

  /**
   * Seleciona de forma determinística a palavra do dia para uma data AAAA-MM-DD.
   * @param {string} dataStr
   * @param {string[]} listaSecretas
   * @returns {string}
   */
  function obterPalavraDoDia(dataStr, listaSecretas) {
    if (!Array.isArray(listaSecretas) || listaSecretas.length === 0) {
      throw new Error("Lista de palavras secretas vazia.");
    }
    const chave = "PALAVRA_SECRETA:" + String(dataStr || DATA_BASE);
    let hash = 2166136261;
    for (let i = 0; i < chave.length; i++) {
      hash ^= chave.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const indice = (hash >>> 0) % listaSecretas.length;
    return listaSecretas[indice];
  }

  /**
   * Retorna objeto padrão de estatísticas diárias.
   */
  function criarEstatisticasIniciais() {
    return {
      partidas: 0,
      vitorias: 0,
      sequenciaAtual: 0,
      maiorSequencia: 0,
      ultimaDataConcluida: null,
      distribuicao: [0, 0, 0, 0, 0, 0]
    };
  }

  /**
   * Atualiza as estatísticas diárias após conclusão da palavra do dia.
   * @param {object} estatisticasAtuais
   * @param {{ data: string, venceu: boolean, numTentativas: number }} resultado
   */
  function registrarResultadoDiario(estatisticasAtuais, resultado) {
    const base = criarEstatisticasIniciais();
    const atual = Object.assign(base, estatisticasAtuais || {});
    atual.distribuicao = Array.isArray(atual.distribuicao) && atual.distribuicao.length === 6
      ? atual.distribuicao.slice()
      : [0, 0, 0, 0, 0, 0];

    const { data, venceu, numTentativas } = resultado;
    if (atual.ultimaDataConcluida === data) {
      return atual;
    }

    atual.partidas += 1;

    if (venceu) {
      atual.vitorias += 1;
      if (numTentativas >= 1 && numTentativas <= 6) {
        atual.distribuicao[numTentativas - 1] += 1;
      }
      const consecutiva =
        atual.ultimaDataConcluida !== null &&
        diferencaDias(atual.ultimaDataConcluida, data) === 1;
      atual.sequenciaAtual = consecutiva ? atual.sequenciaAtual + 1 : 1;
      if (atual.sequenciaAtual > atual.maiorSequencia) {
        atual.maiorSequencia = atual.sequenciaAtual;
      }
    } else {
      atual.sequenciaAtual = 0;
    }

    atual.ultimaDataConcluida = data;
    return atual;
  }

  /**
   * Sorteia uma palavra para partida livre evitando a palavra do dia atual e a anterior.
   * @param {string[]} listaSecretas
   * @param {string} [palavraDoDia]
   * @param {string} [ultimaLivre]
   * @returns {string}
   */
  function sortearPalavraLivre(listaSecretas, palavraDoDia, ultimaLivre) {
    if (!Array.isArray(listaSecretas) || listaSecretas.length === 0) {
      throw new Error("Lista de palavras secretas vazia.");
    }
    const candidatas = listaSecretas.filter(
      (p) => p !== palavraDoDia && p !== ultimaLivre
    );
    const pool = candidatas.length > 0 ? candidatas : listaSecretas;
    const indice = Math.floor(Math.random() * pool.length);
    return pool[indice];
  }

  /**
   * Gera texto compartilhável sem revelar a palavra secreta.
   * @param {{ modo?: "dia" | "livre", numeroDia?: number, nomeTema?: string, avaliacoes: string[][], venceu: boolean }} dados
   * @returns {string}
   */
  function gerarTextoCompartilhamento(dados) {
    const placar = dados.venceu ? String(dados.avaliacoes.length) : "X";
    const nomeTema =
      typeof dados.nomeTema === "string" ? dados.nomeTema.trim() : "";
    const titulo =
      dados.modo === "livre"
        ? nomeTema
          ? `Palavra Secreta (Livre · ${nomeTema})`
          : "Palavra Secreta (Livre)"
        : `Palavra Secreta #${dados.numeroDia}`;
    const cabecalho = `${titulo} ${placar}/6`;
    const linhas = (dados.avaliacoes || []).map((linha) =>
      linha.map((dica) => EMOJIS_DICA[dica] || "⬛").join("")
    );
    return `${cabecalho}\n\n${linhas.join("\n")}`;
  }

  /**
   * Formata o tempo restante até a meia-noite local (HH:MM:SS).
   * @param {Date} [agora]
   * @returns {string}
   */
  function calcularTempoRestanteMeiaNoite(agora) {
    const d = agora instanceof Date ? agora : new Date();
    const meiaNoite = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0);
    const diffSeg = Math.max(0, Math.floor((meiaNoite.getTime() - d.getTime()) / 1000));
    const h = String(Math.floor(diffSeg / 3600)).padStart(2, "0");
    const m = String(Math.floor((diffSeg % 3600) / 60)).padStart(2, "0");
    const s = String(diffSeg % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }

  return {
    DATA_BASE,
    obterDataLocalFormatada,
    diferencaDias,
    calcularNumeroDia,
    obterPalavraDoDia,
    sortearPalavraLivre,
    criarEstatisticasIniciais,
    registrarResultadoDiario,
    gerarTextoCompartilhamento,
    calcularTempoRestanteMeiaNoite
  };
});
