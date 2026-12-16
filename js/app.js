(function () {
  "use strict";

  const {
    PALAVRAS_SECRETAS,
    PALAVRAS_ACEITAS,
    LISTAS_TEMATICAS = []
  } = window.ListaPalavras;
  const {
    TAMANHO_PALAVRA,
    MAX_TENTATIVAS,
    criarConjuntoAceitas,
    validarTentativa,
    avaliarTentativa,
    atualizarEstadoTeclado
  } = window.JogoRegras;
  const {
    obterDataLocalFormatada,
    calcularNumeroDia,
    obterPalavraDoDia,
    sortearPalavraLivre,
    criarEstatisticasIniciais,
    registrarResultadoDiario,
    gerarTextoCompartilhamento,
    calcularTempoRestanteMeiaNoite
  } = window.DiarioEstatisticas;

  const LINHAS_TECLADO = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["ENVIAR", "Z", "X", "C", "V", "B", "N", "M", "APAGAR"]
  ];

  const ICONES_DICA = {
    certa: { icone: "check", texto: "certa no lugar" },
    outro_lugar: { icone: "radio_button_unchecked", texto: "existe em outro lugar" },
    nao_existe: { icone: "close", texto: "não existe" }
  };

  const conjuntoAceitas = criarConjuntoAceitas(PALAVRAS_ACEITAS);

  const CHAVE_REGRAS_VISTAS = "palavra_secreta_regras_vistas";
  const CHAVE_DIA_CONCLUIDO = "palavra_secreta_dia_concluido";
  const CHAVE_DIA_ANDAMENTO = "palavra_secreta_dia_andamento";
  const CHAVE_ESTATISTICAS = "palavra_secreta_estatisticas";
  const CHAVE_TEMA = "palavra_secreta_tema";

  const TEMAS = ["claro", "escuro", "alto-contraste"];
  const NOMES_TEMAS = {
    claro: "Claro",
    escuro: "Escuro",
    "alto-contraste": "Alto contraste"
  };

  let modoAtual = "dia";
  let temaLivreAtual = "todas";
  const ultimaLivrePorTema = {};
  let virouDiaAoConcluir = false;

  const estadoDia = {
    dataAtual: "",
    numeroDia: 1,
    palavraSecreta: "",
    tentativas: [],
    avaliacoes: [],
    digitacaoAtual: "",
    estadoTeclado: {},
    encerrada: false,
    venceu: false,
    retomada: false
  };

  const estadoLivre = {
    palavraSecreta: "",
    temaNome: "",
    tentativas: [],
    avaliacoes: [],
    digitacaoAtual: "",
    estadoTeclado: {},
    encerrada: false,
    venceu: false
  };

  let timerAviso = null;
  let timerContagem = null;

  const elTabDia = document.getElementById("tab-dia");
  const elTabLivre = document.getElementById("tab-livre");
  const elSeletorTemas = document.getElementById("seletor-temas");
  const elTabuleiro = document.getElementById("tabuleiro");
  const elTeclado = document.getElementById("teclado");
  const elEstadoTexto = document.getElementById("estado-texto");
  const elAviso = document.getElementById("aviso-jogo");
  const elAvisoTexto = document.getElementById("aviso-texto");
  const elResultado = document.getElementById("resultado-jogo");
  const elResultadoIcone = document.getElementById("resultado-icone");
  const elResultadoTexto = document.getElementById("resultado-texto");
  const elBtnEstatisticas = document.getElementById("btn-estatisticas");
  const elBtnTema = document.getElementById("btn-tema");
  const elBtnVerResumo = document.getElementById("btn-ver-resumo");
  const elBtnComoJogar = document.getElementById("btn-como-jogar");
  const elModalComoJogar = document.getElementById("modal-como-jogar");
  const elBtnFecharRegras = document.getElementById("btn-fechar-regras");
  const elBtnComecarJogar = document.getElementById("btn-comecar-jogar");
  const elModalFim = document.getElementById("modal-fim-partida");
  const elBtnFecharFim = document.getElementById("btn-fechar-fim");
  const elFimSelo = document.getElementById("fim-selo");
  const elFimSeloIcone = document.getElementById("fim-selo-icone");
  const elFimSeloTexto = document.getElementById("fim-selo-texto");
  const elTituloFim = document.getElementById("titulo-fim-partida");
  const elStatPartidas = document.getElementById("stat-partidas");
  const elStatVitorias = document.getElementById("stat-vitorias");
  const elStatSequencia = document.getElementById("stat-sequencia");
  const elStatMaiorSequencia = document.getElementById("stat-maior-sequencia");
  const elGrafico = document.getElementById("grafico-distribuicao");
  const elSecaoCompartilhar = document.getElementById("secao-compartilhar");
  const elBtnCompartilhar = document.getElementById("btn-compartilhar");
  const elAvisoCopiado = document.getElementById("aviso-copiado");
  const elTextoManual = document.getElementById("texto-compartilhar-manual");
  const elTempoProxima = document.getElementById("tempo-proxima");
  const elBtnJogarLivreModal = document.getElementById("btn-jogar-livre-modal");

  function obterEstadoAtivo() {
    return modoAtual === "dia" ? estadoDia : estadoLivre;
  }

  function lerJsonLocal(chave, padrao) {
    try {
      const bruto = localStorage.getItem(chave);
      return bruto ? JSON.parse(bruto) : padrao;
    } catch (_e) {
      return padrao;
    }
  }

  function salvarJsonLocal(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch (_e) {
      // Ignora caso localStorage esteja indisponível
    }
  }

  function removerLocal(chave) {
    try {
      localStorage.removeItem(chave);
    } catch (_e) {
      // Ignora caso localStorage esteja indisponível
    }
  }

  function reconstruirTentativas(alvo, tentativas) {
    alvo.tentativas = tentativas.slice();
    alvo.avaliacoes = tentativas.map((t) =>
      avaliarTentativa(t, alvo.palavraSecreta)
    );
    alvo.estadoTeclado = {};
    for (let i = 0; i < alvo.tentativas.length; i++) {
      alvo.estadoTeclado = atualizarEstadoTeclado(
        alvo.estadoTeclado,
        alvo.tentativas[i],
        alvo.avaliacoes[i]
      );
    }
  }

  function lerTemaInicial() {
    try {
      const salvo = localStorage.getItem(CHAVE_TEMA);
      if (TEMAS.includes(salvo)) {
        return salvo;
      }
    } catch (_e) {
      // Ignora
    }
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "escuro";
    }
    return "claro";
  }

  function aplicarTema(tema) {
    document.documentElement.setAttribute("data-tema", tema);
    const nome = NOMES_TEMAS[tema] || "Claro";
    elBtnTema.setAttribute("aria-label", "Alternar tema (atual: " + nome + ")");
    elBtnTema.setAttribute("title", "Tema: " + nome);
  }

  function alternarTema() {
    const atual = document.documentElement.getAttribute("data-tema") || "claro";
    const idx = TEMAS.indexOf(atual);
    const proximo = TEMAS[(idx + 1) % TEMAS.length];
    aplicarTema(proximo);
    try {
      localStorage.setItem(CHAVE_TEMA, proximo);
    } catch (_e) {
      // Ignora
    }
  }

  function iniciarDia() {
    const dataHoje = obterDataLocalFormatada();
    estadoDia.dataAtual = dataHoje;
    estadoDia.numeroDia = calcularNumeroDia(dataHoje);
    estadoDia.palavraSecreta = obterPalavraDoDia(dataHoje, PALAVRAS_SECRETAS);
    estadoDia.tentativas = [];
    estadoDia.avaliacoes = [];
    estadoDia.digitacaoAtual = "";
    estadoDia.estadoTeclado = {};
    estadoDia.encerrada = false;
    estadoDia.venceu = false;
    estadoDia.retomada = false;
    virouDiaAoConcluir = false;

    const concluida = lerJsonLocal(CHAVE_DIA_CONCLUIDO, null);
    if (concluida && concluida.data === dataHoje && Array.isArray(concluida.tentativas)) {
      reconstruirTentativas(estadoDia, concluida.tentativas);
      estadoDia.encerrada = true;
      estadoDia.venceu = Boolean(concluida.venceu);
      return;
    }

    const andamento = lerJsonLocal(CHAVE_DIA_ANDAMENTO, null);
    if (andamento && andamento.data === dataHoje && Array.isArray(andamento.tentativas) && andamento.tentativas.length > 0) {
      reconstruirTentativas(estadoDia, andamento.tentativas);
      estadoDia.retomada = true;
    }
  }

  function obterTemaLivreAtivo() {
    if (temaLivreAtual === "todas") return null;
    const encontrado = LISTAS_TEMATICAS.find((t) => t.id === temaLivreAtual);
    if (!encontrado) {
      temaLivreAtual = "todas";
      return null;
    }
    return encontrado;
  }

  function iniciarLivre() {
    const tema = obterTemaLivreAtivo();
    const chaveTema = tema ? tema.id : "todas";
    const listaBase = tema ? tema.palavras : PALAVRAS_SECRETAS;
    const novaPalavra = sortearPalavraLivre(
      listaBase,
      estadoDia.palavraSecreta,
      ultimaLivrePorTema[chaveTema] || ""
    );
    ultimaLivrePorTema[chaveTema] = novaPalavra;
    estadoLivre.palavraSecreta = novaPalavra;
    estadoLivre.temaNome = tema ? tema.nome : "";
    estadoLivre.tentativas = [];
    estadoLivre.avaliacoes = [];
    estadoLivre.digitacaoAtual = "";
    estadoLivre.estadoTeclado = {};
    estadoLivre.encerrada = false;
    estadoLivre.venceu = false;
  }

  function selecionarTemaLivre(idTema) {
    const valido =
      idTema === "todas" || LISTAS_TEMATICAS.some((t) => t.id === idTema);
    const proximo = valido ? idTema : "todas";
    if (proximo === temaLivreAtual && estadoLivre.palavraSecreta) {
      return;
    }
    temaLivreAtual = proximo;
    iniciarLivre();
    ocultarAviso();
    atualizarBannerResultado();
    renderizarTudo();
  }

  function renderizarSeletorTemas() {
    if (!elSeletorTemas) return;
    elSeletorTemas.hidden = modoAtual !== "livre";
    if (modoAtual !== "livre") return;

    elSeletorTemas.innerHTML = "";
    const opcoes = [{ id: "todas", nome: "Todas" }].concat(
      LISTAS_TEMATICAS.map((t) => ({ id: t.id, nome: t.nome }))
    );

    for (const opcao of opcoes) {
      const btn = document.createElement("button");
      const ativo = opcao.id === temaLivreAtual;
      btn.type = "button";
      btn.className = "chip-tema" + (ativo ? " chip-tema-ativo" : "");
      btn.setAttribute("aria-pressed", ativo ? "true" : "false");
      btn.textContent = opcao.nome;
      btn.addEventListener("click", function () {
        selecionarTemaLivre(opcao.id);
      });
      elSeletorTemas.appendChild(btn);
    }
  }

  function alternarModo(novoModo) {
    modoAtual = novoModo;
    const ehDia = novoModo === "dia";
    elTabDia.classList.toggle("aba-ativa", ehDia);
    elTabDia.setAttribute("aria-selected", ehDia ? "true" : "false");
    elTabDia.tabIndex = ehDia ? 0 : -1;

    elTabLivre.classList.toggle("aba-ativa", !ehDia);
    elTabLivre.setAttribute("aria-selected", !ehDia ? "true" : "false");
    elTabLivre.tabIndex = !ehDia ? 0 : -1;

    if (!ehDia && !estadoLivre.palavraSecreta) {
      iniciarLivre();
    }

    ocultarAviso();
    atualizarBannerResultado();
    renderizarTudo();
  }

  function mostrarAviso(mensagem) {
    elAvisoTexto.textContent = mensagem;
    elAviso.hidden = false;
    if (timerAviso) {
      clearTimeout(timerAviso);
    }
    timerAviso = setTimeout(ocultarAviso, 2600);
  }

  function ocultarAviso() {
    elAviso.hidden = true;
    elAvisoTexto.textContent = "";
  }

  function balancarLinhaAtual() {
    const estado = obterEstadoAtivo();
    const linha = elTabuleiro.children[estado.tentativas.length];
    if (!linha) return;
    linha.classList.remove("linha-balancando");
    void linha.offsetWidth;
    linha.classList.add("linha-balancando");
  }

  function adicionarLetra(letra) {
    const estado = obterEstadoAtivo();
    if (estado.encerrada) return;
    if (estado.digitacaoAtual.length >= TAMANHO_PALAVRA) return;
    estado.digitacaoAtual += letra;
    renderizarTabuleiro();
  }

  function apagarLetra() {
    const estado = obterEstadoAtivo();
    if (estado.encerrada) return;
    if (estado.digitacaoAtual.length === 0) return;
    estado.digitacaoAtual = estado.digitacaoAtual.slice(0, -1);
    renderizarTabuleiro();
  }

  function confirmarTentativa() {
    const estado = obterEstadoAtivo();
    if (estado.encerrada) return;

    const validacao = validarTentativa(
      estado.digitacaoAtual,
      estado.tentativas,
      conjuntoAceitas
    );

    if (!validacao.valido) {
      mostrarAviso(validacao.mensagem);
      balancarLinhaAtual();
      return;
    }

    ocultarAviso();
    const tentativa = validacao.normalizada;
    const avaliacao = avaliarTentativa(tentativa, estado.palavraSecreta);

    estado.tentativas.push(tentativa);
    estado.avaliacoes.push(avaliacao);
    estado.estadoTeclado = atualizarEstadoTeclado(
      estado.estadoTeclado,
      tentativa,
      avaliacao
    );
    estado.digitacaoAtual = "";

    const acertou = avaliacao.every((dica) => dica === "certa");
    const terminou = acertou || estado.tentativas.length >= MAX_TENTATIVAS;

    if (modoAtual === "dia") {
      if (!terminou) {
        salvarJsonLocal(CHAVE_DIA_ANDAMENTO, {
          data: estado.dataAtual,
          numero: estado.numeroDia,
          tentativas: estado.tentativas
        });
      } else {
        removerLocal(CHAVE_DIA_ANDAMENTO);
        estado.encerrada = true;
        estado.venceu = acertou;

        salvarJsonLocal(CHAVE_DIA_CONCLUIDO, {
          data: estado.dataAtual,
          numero: estado.numeroDia,
          palavraSecreta: estado.palavraSecreta,
          tentativas: estado.tentativas,
          venceu: estado.venceu
        });

        const statsAtuais = lerJsonLocal(CHAVE_ESTATISTICAS, criarEstatisticasIniciais());
        const statsNovas = registrarResultadoDiario(statsAtuais, {
          data: estado.dataAtual,
          venceu: estado.venceu,
          numTentativas: estado.tentativas.length
        });
        salvarJsonLocal(CHAVE_ESTATISTICAS, statsNovas);

        if (obterDataLocalFormatada() !== estado.dataAtual) {
          virouDiaAoConcluir = true;
        }
      }
    } else if (terminou) {
      estado.encerrada = true;
      estado.venceu = acertou;
    }

    atualizarBannerResultado();
    renderizarTudo();

    if (terminou) {
      setTimeout(abrirFimPartida, 350);
    }
  }

  function atualizarBannerResultado() {
    const estado = obterEstadoAtivo();
    if (!estado.encerrada) {
      elResultado.hidden = true;
      return;
    }
    if (estado.venceu) {
      elResultadoIcone.textContent = "check_circle";
      elResultadoTexto.textContent =
        "Parabéns! Você acertou a palavra " +
        estado.palavraSecreta +
        " em " +
        estado.tentativas.length +
        " de " +
        MAX_TENTATIVAS +
        " tentativas.";
    } else {
      elResultadoIcone.textContent = "info";
      elResultadoTexto.textContent =
        "Fim das tentativas. A palavra secreta era " + estado.palavraSecreta + ".";
    }
    elBtnVerResumo.textContent = modoAtual === "dia" ? "Ver estatísticas" : "Ver resultado";
    elResultado.hidden = false;
  }

  function renderizarTabuleiro() {
    const estado = obterEstadoAtivo();
    elTabuleiro.innerHTML = "";

    for (let i = 0; i < MAX_TENTATIVAS; i++) {
      const linha = document.createElement("div");
      linha.className = "linha-tabuleiro";

      const tentativaEnviada = estado.tentativas[i];
      const avaliacao = estado.avaliacoes[i];
      const ehLinhaAtual = !estado.encerrada && i === estado.tentativas.length;

      for (let j = 0; j < TAMANHO_PALAVRA; j++) {
        const peca = document.createElement("div");
        peca.className = "peca";

        if (tentativaEnviada) {
          const letra = tentativaEnviada[j];
          const dica = avaliacao[j];
          const infoDica = ICONES_DICA[dica];

          peca.classList.add("peca-" + dica.replace("_", "-"));
          peca.setAttribute("aria-label", letra + ", " + infoDica.texto);

          const spanLetra = document.createElement("span");
          spanLetra.textContent = letra;
          peca.appendChild(spanLetra);

          const spanSinal = document.createElement("span");
          spanSinal.className = "material-symbols-outlined peca-sinal";
          spanSinal.setAttribute("aria-hidden", "true");
          spanSinal.textContent = infoDica.icone;
          peca.appendChild(spanSinal);
        } else if (ehLinhaAtual) {
          const letra = estado.digitacaoAtual[j] || "";
          if (letra) {
            peca.classList.add("peca-digitando");
            peca.textContent = letra;
          } else if (j === estado.digitacaoAtual.length) {
            peca.classList.add("peca-foco");
          }
        }

        linha.appendChild(peca);
      }

      elTabuleiro.appendChild(linha);
    }
  }

  function renderizarTeclado() {
    const estado = obterEstadoAtivo();
    elTeclado.innerHTML = "";

    for (const fila of LINHAS_TECLADO) {
      const divFila = document.createElement("div");
      divFila.className = "linha-teclado";

      for (const tecla of fila) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tecla";

        if (tecla === "ENVIAR") {
          btn.classList.add("tecla-acao");
          btn.textContent = "ENVIAR";
          btn.setAttribute("aria-label", "Confirmar tentativa");
          btn.addEventListener("click", confirmarTentativa);
        } else if (tecla === "APAGAR") {
          btn.classList.add("tecla-acao");
          btn.setAttribute("aria-label", "Apagar última letra");
          const icone = document.createElement("span");
          icone.className = "material-symbols-outlined";
          icone.setAttribute("aria-hidden", "true");
          icone.textContent = "backspace";
          btn.appendChild(icone);
          btn.addEventListener("click", apagarLetra);
        } else {
          const dica = estado.estadoTeclado[tecla];
          btn.textContent = tecla;
          if (dica) {
            const infoDica = ICONES_DICA[dica];
            btn.classList.add("tecla-" + dica.replace("_", "-"));
            btn.setAttribute("aria-label", tecla + ", " + infoDica.texto);

            const sinal = document.createElement("span");
            sinal.className = "material-symbols-outlined tecla-sinal";
            sinal.setAttribute("aria-hidden", "true");
            sinal.textContent = infoDica.icone;
            btn.appendChild(sinal);
          } else {
            btn.setAttribute("aria-label", "Letra " + tecla);
          }
          btn.addEventListener("click", function () {
            adicionarLetra(tecla);
          });
        }

        divFila.appendChild(btn);
      }

      elTeclado.appendChild(divFila);
    }
  }

  function renderizarEstadoTexto() {
    const estado = obterEstadoAtivo();
    if (modoAtual === "dia") {
      const prefixo = "Palavra do dia #" + estado.numeroDia + " · ";
      if (estado.encerrada) {
        elEstadoTexto.textContent = estado.venceu
          ? prefixo + "Concluída em " + estado.tentativas.length + " de " + MAX_TENTATIVAS
          : prefixo + "Concluída · 6 de 6 tentativas";
      } else if (estado.retomada) {
        elEstadoTexto.textContent =
          prefixo + "Partida retomada (" + estado.tentativas.length + " de " + MAX_TENTATIVAS + " tentativas)";
      } else {
        elEstadoTexto.textContent =
          prefixo + "Tentativa " + (estado.tentativas.length + 1) + " de " + MAX_TENTATIVAS;
      }
    } else {
      const rotuloLivre = estado.temaNome
        ? "Partida livre (" + estado.temaNome + ")"
        : "Partida livre";
      if (estado.encerrada) {
        elEstadoTexto.textContent = estado.venceu
          ? rotuloLivre + " · Vitória em " + estado.tentativas.length + " de " + MAX_TENTATIVAS
          : rotuloLivre + " · 6 de 6 tentativas";
      } else {
        elEstadoTexto.textContent =
          rotuloLivre + " · Tentativa " + (estado.tentativas.length + 1) + " de " + MAX_TENTATIVAS;
      }
    }
  }

  function renderizarTudo() {
    renderizarSeletorTemas();
    renderizarEstadoTexto();
    renderizarTabuleiro();
    renderizarTeclado();
  }

  function regrasJaVistas() {
    try {
      return localStorage.getItem(CHAVE_REGRAS_VISTAS) === "1";
    } catch (_e) {
      return false;
    }
  }

  function marcarRegrasVistas() {
    try {
      localStorage.setItem(CHAVE_REGRAS_VISTAS, "1");
    } catch (_e) {
      // Ignora
    }
  }

  function abrirComoJogar() {
    elModalComoJogar.hidden = false;
    elBtnComecarJogar.focus();
  }

  function fecharComoJogar() {
    elModalComoJogar.hidden = true;
    marcarRegrasVistas();
  }

  function atualizarContagem() {
    elTempoProxima.textContent = calcularTempoRestanteMeiaNoite();
  }

  function renderizarFimPartida() {
    const estado = obterEstadoAtivo();
    const stats = lerJsonLocal(CHAVE_ESTATISTICAS, criarEstatisticasIniciais());
    const pct = stats.partidas > 0 ? Math.round((stats.vitorias / stats.partidas) * 100) : 0;

    elStatPartidas.textContent = String(stats.partidas);
    elStatVitorias.textContent = pct + "%";
    elStatSequencia.textContent = String(stats.sequenciaAtual);
    elStatMaiorSequencia.textContent = String(stats.maiorSequencia);

    if (estado.encerrada) {
      elFimSelo.hidden = false;
      elFimSelo.classList.toggle("fim-selo-derrota", !estado.venceu);
      elFimSeloIcone.textContent = estado.venceu ? "check_circle" : "info";
      elFimSeloTexto.textContent =
        modoAtual === "dia"
          ? "Palavra do dia #" + estado.numeroDia + " concluída"
          : estadoLivre.temaNome
            ? "Partida livre (" + estadoLivre.temaNome + ") concluída"
            : "Partida livre concluída";
      elTituloFim.textContent = estado.venceu
        ? "Você acertou em " + estado.tentativas.length + (estado.tentativas.length === 1 ? " tentativa!" : " tentativas!")
        : "A palavra era " + estado.palavraSecreta;
      elSecaoCompartilhar.hidden = false;
    } else {
      elFimSelo.hidden = true;
      elTituloFim.textContent = "Estatísticas da palavra do dia";
      elSecaoCompartilhar.hidden = true;
    }

    elBtnJogarLivreModal.textContent =
      modoAtual === "livre" && estado.encerrada ? "Nova partida livre" : "Jogar partida livre";

    elGrafico.innerHTML = "";
    const distribuicao = Array.isArray(stats.distribuicao) ? stats.distribuicao : [0, 0, 0, 0, 0, 0];
    const maximo = Math.max(1, ...distribuicao);

    for (let i = 0; i < 6; i++) {
      const qtd = distribuicao[i] || 0;
      const larguraPct = Math.max(10, Math.round((qtd / maximo) * 100));
      const linha = document.createElement("div");
      linha.className = "barra-linha";

      const rotulo = document.createElement("span");
      rotulo.className = "barra-rotulo";
      rotulo.textContent = String(i + 1);

      const trilha = document.createElement("div");
      trilha.className = "barra-trilha";

      const barra = document.createElement("div");
      barra.className = "barra-preenchimento";
      if (modoAtual === "dia" && estado.encerrada && estado.venceu && estado.tentativas.length === i + 1) {
        barra.classList.add("barra-destaque");
      }
      barra.style.width = larguraPct + "%";
      barra.textContent = String(qtd);

      trilha.appendChild(barra);
      linha.appendChild(rotulo);
      linha.appendChild(trilha);
      elGrafico.appendChild(linha);
    }

    elAvisoCopiado.hidden = true;
    elTextoManual.hidden = true;
    atualizarContagem();
  }

  function abrirFimPartida() {
    renderizarFimPartida();
    elModalFim.hidden = false;
    if (timerContagem) clearInterval(timerContagem);
    timerContagem = setInterval(atualizarContagem, 1000);
    elBtnFecharFim.focus();
  }

  function fecharFimPartida() {
    elModalFim.hidden = true;
    if (timerContagem) {
      clearInterval(timerContagem);
      timerContagem = null;
    }
    if (virouDiaAoConcluir && modoAtual === "dia") {
      aplicarTema(lerTemaInicial());
  iniciarDia();
      atualizarBannerResultado();
      renderizarTudo();
    }
  }

  function compartilharResultado() {
    const estado = obterEstadoAtivo();
    if (!estado.encerrada) return;
    const texto = gerarTextoCompartilhamento({
      modo: modoAtual,
      numeroDia: estadoDia.numeroDia,
      nomeTema: modoAtual === "livre" ? estadoLivre.temaNome : "",
      avaliacoes: estado.avaliacoes,
      venceu: estado.venceu
    });

    const confirmarCopia = function () {
      elAvisoCopiado.textContent = "Resultado copiado! Cole no seu grupo.";
      elAvisoCopiado.hidden = false;
      elTextoManual.hidden = true;
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(confirmarCopia).catch(function () {
        elTextoManual.value = texto;
        elTextoManual.hidden = false;
        elTextoManual.select();
        elAvisoCopiado.textContent = "Copie o texto abaixo:";
        elAvisoCopiado.hidden = false;
      });
    } else {
      elTextoManual.value = texto;
      elTextoManual.hidden = false;
      elTextoManual.select();
      elAvisoCopiado.textContent = "Copie o texto abaixo:";
      elAvisoCopiado.hidden = false;
    }
  }

  document.addEventListener("keydown", function (evento) {
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (!elModalComoJogar.hidden) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        fecharComoJogar();
      }
      return;
    }
    if (!elModalFim.hidden) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        fecharFimPartida();
      }
      return;
    }
    if (evento.key === "Enter") {
      evento.preventDefault();
      confirmarTentativa();
      return;
    }
    if (evento.key === "Backspace") {
      evento.preventDefault();
      apagarLetra();
      return;
    }
    const letra = evento.key.toUpperCase();
    if (/^[A-ZÇ]$/.test(letra)) {
      adicionarLetra(letra === "Ç" ? "C" : letra);
    }
  });

  elTabDia.addEventListener("click", function () {
    alternarModo("dia");
  });
  elTabLivre.addEventListener("click", function () {
    alternarModo("livre");
  });
  elBtnEstatisticas.addEventListener("click", abrirFimPartida);
  elBtnTema.addEventListener("click", alternarTema);
  elBtnVerResumo.addEventListener("click", abrirFimPartida);
  elBtnFecharFim.addEventListener("click", fecharFimPartida);
  elBtnCompartilhar.addEventListener("click", compartilharResultado);
  elBtnJogarLivreModal.addEventListener("click", function () {
    fecharFimPartida();
    iniciarLivre();
    alternarModo("livre");
  });
  elModalFim.addEventListener("click", function (evento) {
    if (evento.target === elModalFim) {
      fecharFimPartida();
    }
  });

  elBtnComoJogar.addEventListener("click", abrirComoJogar);
  elBtnFecharRegras.addEventListener("click", fecharComoJogar);
  elBtnComecarJogar.addEventListener("click", fecharComoJogar);
  elModalComoJogar.addEventListener("click", function (evento) {
    if (evento.target === elModalComoJogar) {
      fecharComoJogar();
    }
  });

  aplicarTema(lerTemaInicial());
  iniciarDia();
  atualizarBannerResultado();
  renderizarTudo();
  if (!regrasJaVistas()) {
    abrirComoJogar();
  }
})();
