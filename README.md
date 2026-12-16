# Palavra Secreta

Jogo diário e gratuito de adivinhação de palavras de 5 letras em português, sem anúncios e sem exigência de cadastro.

**[Jogar agora](https://vibecodersensato.github.io/jogo-palavras/)**

## Para quem é

- **Jogadores casuais:** pessoas que gostam de passatempos rápidos com palavras em português para jogar diariamente e comparar resultados com amigos.
- **Professores de português:** docentes que buscam uma atividade rápida de vocabulário para usar em sala de aula sem exigir cadastro dos alunos.
- **Alunos e estudantes:** pessoas que praticam vocabulário e ortografia em sala de aula ou fora dela de forma imediata e sem cadastro.

## Funcionalidades

- **Acervo em português sem acentos na digitação:** aceita palavras válidas de 5 letras ignorando acentos e cedilha, revelando a grafia correta ao fim da partida.
- **Partida com até 6 tentativas e teclado próprio:** permite digitar pelo teclado na tela ou físico, apagar antes de confirmar e impede tentativas inválidas ou repetidas sem gastar chance.
- **Dicas acessíveis por letra:** indica em cada letra se está certa no lugar, em outro lugar ou não existe (inclusive com letras repetidas), combinando cor e sinal visual na grade e no teclado.
- **Como jogar:** exibe regras e exemplos de dicas na primeira visita e permite consulta a qualquer momento sem perder a partida em andamento.
- **Palavra do dia:** desafio diário igual para todos na mesma data local, com contagem regressiva até a próxima palavra.
- **Estatísticas e compartilhamento:** registra partidas, vitórias, sequência atual, maior sequência e distribuição por tentativas no próprio navegador, com cópia do resultado sem revelar a palavra secreta.
- **Retomada automática, partidas livres e listas temáticas:** retoma a partida do dia de onde parou ao reabrir o jogo, permite concluir partidas iniciadas antes da meia-noite e oferece partidas livres ilimitadas (com opção geral ou 6 listas temáticas curadas: Animais, Natureza e Ciências, Lugares e Geografia, Alimentos e Culinária, Tecnologia e Programação) sem alterar as estatísticas diárias.
- **Temas claro, escuro e alto contraste:** segue a preferência do aparelho na primeira visita e permite alternar entre os três modos mantendo sinais visuais em todas as dicas.

## Tecnologias

- HTML5, CSS3 e JavaScript (ES2022)
- Armazenamento local do navegador (`localStorage`)
- Testes automatizados nativos com Node.js (`node --test`)
- Hospedagem estática via GitHub Pages

## Estrutura do projeto

    index.html    Página principal do jogo e painel de regras
    css/          Folha de estilo com tokens visuais e acessibilidade
    js/           Listas de palavras, regras puras do jogo e interface
    tests/        Testes automatizados das listas e regras
    assets/       Marca e fontes locais

## Como rodar

### Pré-requisitos

- Navegador web moderno (para jogar)
- Node.js (opcional, para servidor local, testes e formatação)

### Comandos

| Ação | Comando |
|---|---|
| Instalar dependências | Não se aplica |
| Rodar em desenvolvimento | `npx serve .` (ou abrir `index.html` no navegador) |
| Build | Não se aplica |
| Testes | `node --test tests/*.test.js` |
| Lint | `npx prettier --check .` |
| Verificar atualizações | Não se aplica |
| Auditoria de segurança | Não se aplica |

## Versão atual

1.1.0. O histórico completo está em [CHANGELOG.md](CHANGELOG.md).

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
