# Muvuki

Minigames de festa no navegador, de dois jeitos: com uma tela grande de painel e os aparelhos de controle, ou cada um só no próprio aparelho.

O **painel** é a tela que todos olham: uma TV, um monitor, um projetor ou um computador. O **aparelho** é o que cada pessoa usa para jogar: celular, tablet ou computador.

1. Abra o painel em uma tela grande.
2. Escaneie o QR Code com o aparelho para entrar na sala.
3. Vote no minigame, toque em Pronto e jogue.

Grátis, sem contas e sem instalar nada. Em desenvolvimento.

## Jogos

- **Solo ou em grupo:** Chefão (todos contra um robô gigante), Labirinto (cooperativo), Palpite, Sabichão, Última Carta (sozinho, contra dois robôs), Vinte e Um, Palavra Secreta, Reflexo, Sequência, Conta Rápida, Cor Trocada, Verdade ou Mentira, O Intruso, Memória e Dedo Nervoso.
- **De tabuleiro, a partir de 2 jogadores:** Dominó, Magnata, Leilão, Detetive, Corrida Maluca, Sumô, Batalha Naval (dois times) e Caça ao Tesouro (cooperativo). Com o painel, o tabuleiro fica nele, e a mão ou o plano de cada um, no aparelho.
- **A partir de 2 jogadores:** Bomba-Relógio, Quatro em Linha e Pedra, Papel e Tesoura (um contra um), Cabo de Guerra e Conquista (dois times), Desarme a Bomba, Fuga, Pane na Nave e Sem Palavras (cooperativos).
- **A partir de 3 jogadores:** Duelo (um contra um, com apostas), Espiões e Palavra Proibida (dois times, a partir de 4), Sintonia, Rabisco, Quem Me Conhece?, Impostor, Blefe, Frase Premiada, Quem é mais... e O Que Você Prefere?

O servidor registra a hora de chegada de cada resposta: entre quem acerta, quem envia antes ganha mais pontos. A regra fica em `Game` (`register` e `speedBonus`) e vale para todo jogo com resposta certa.

Com uma sala aberta, o painel e os aparelhos não apagam a tela, e o painel também não apaga na tela inicial (`KeepAwake`): Wake Lock ou, nas TVs antigas, um vídeo mudo atrás da página.

## Sala

- **Guia:** antes do jogo, o painel e os aparelhos mostram três passos ilustrados (`client/src/guide-art.ts`). Começa quando todos tocam em "Entendi!", quando o dono começa ou em 90 s. O dono pode desligar.
- **Sala sem painel:** em `/play/`, qualquer pessoa cria a sala e convida pelo link ou pelo QR Code. Sem uma tela na sala (`hasScreen`), cada aparelho mostra também o que ficaria no painel. Os tabuleiros são os mesmos do painel (`client/src/boards`), com `compact` nas telas pequenas. Um painel pode entrar depois, com o código da sala.
- **Votação:** os jogos com voto ficam fixos no painel, com o avatar de quem votou. Os outros passam nos lugares que sobram.
- **Robôs:** o dono completa a sala com robôs fáceis, médios ou difíceis. Cada jogo diz o que eles fazem em `robotMove`, e `humansOnly` (`GAMES`) marca os jogos de conversa, que eles não jogam.
- **Perguntas da Casa:** o dono escreve as próprias perguntas no aparelho. Elas ficam guardadas só no painel dele, e com três ou mais o jogo entra na votação.
- **Plateia:** com as 12 vagas ocupadas, até 20 pessoas entram pelo mesmo QR Code para reagir e apostar em quem vai ganhar. Quando abre uma vaga no salão, qualquer uma delas pode pegar.
- **Prêmios da festa:** o dono pede no salão ou no placar, e cada jogador recebe um pelo que fez na festa.
- **Aleatório e Torneio:** não são jogos, mas também recebem votos. O Aleatório sorteia um jogo. O Torneio sorteia 3, 5 ou 7 que cabem no número de jogadores e joga todos em sequência: cada um vale até 1000 pontos, pela posição, e o último vale o dobro.
- **Início automático:** com mais de 75% prontos, a sala segue em 5 segundos sem esperar os outros. Com todos prontos, segue na hora.
- **Queda de conexão:** a vaga fica guardada por 2 minutos, e o painel e o aparelho mostram quanto falta.
- **Tempo da festa:** conta a partir da primeira partida.
- **Tela acesa:** o painel toca um vídeo discreto atrás da página, em tela cheia depois do primeiro toque ou tecla. É a única situação em que a LG diz segurar o protetor de tela. No aparelho vale o Wake Lock.
- **Ajustes:** o dono muda tempos e rodadas de cada jogo, com os limites em `GAMES` (shared), e as opções da sala (`OPTION_KEYS`).
- **Placar:** é do grupo. Quando alguém entra ou sai, começa outro; o mesmo grupo de volta reencontra os pontos.
- **Perguntas:** os jogos sorteiam com `context.draw`, que não repete o que a sala já viu até o banco acabar. O painel guarda isso entre as festas, pela posição no banco: perguntas novas entram sempre no fim.
- **Destaques:** o placar mostra por que cada um pontuou (acertos, tempo, quem enganou), com estrela em quem foi o melhor. Cada jogo anota em `tally` (`backend/src/games/tally.ts`), e o torneio junta as anotações de todos.
- **Som:** toca no painel ou, sem ele, no aparelho do dono (cada um liga ou desliga o do próprio), com música para cada cenário (salão, guia, jogo e fim do torneio) e efeitos para o que acontece na sala. Nos últimos segundos a música acelera e ganha uma camada de tensão. Tudo é gerado no navegador (`client/src/audio`), sem arquivos: `cues.ts` decide o som de cada mudança e `effects.ts`, como ele soa. O dono desliga música e efeitos nos ajustes ou durante o jogo.
- **Rodadas:** todo jogo chama `endRound()` ao dar pontos. É o que alimenta o placar da partida e o histórico.

## Atualizações

Publicar uma versão não derruba a festa quando o servidor tem `STATE_FILE`, em um volume:

1. Quem publica manda `SIGUSR2` ao servidor. As telas avisam que há versão nova, a partida em andamento continua e nenhuma outra começa.
2. Com `playing` em zero no `/api/health`, o servidor pode parar (`SIGTERM`): as salas vão para o arquivo.
3. O servidor novo recupera as salas. As páginas voltam sozinhas e recarregam se a versão delas mudou.

A versão ao lado do nome é `v0.N`, com N crescendo a cada publicação da imagem (`RELEASE`). Fora da imagem, é `dev`.

Se a troca não vier em 30 minutos, as salas voltam ao normal. Sem `STATE_FILE`, reiniciar encerra as salas.

## Idiomas

Português, inglês e espanhol. O idioma é da sala: o dono troca no salão, pelo aparelho, e o painel e todos os aparelhos mudam juntos, com perguntas e palavras. A sala nasce no último idioma usado naquela tela ou no do navegador.

- Telas: `frontend/projects/client/src/i18n`. O `pt.ts` é o molde: faltando um texto em outro idioma, não compila.
- Perguntas e palavras: arquivos de conteúdo em `backend/src/games`, com o tipo `Localized`.

## Endereços

- `/`: site público. Uma TV que abre a raiz vai direto para `/panel/`.
- `/panel/`: painel. O endereço antigo, `/tv/`, redireciona para ele.
- `/play/` e `/play/<código>`: aparelho de quem joga.
- Só `muvuki.party` pode aparecer nas buscas: qualquer outro endereço, o painel e as salas respondem com `X-Robots-Tag: noindex`.

## Desenvolvimento

Requer Node 26. Na raiz do repositório:

```bash
npm ci
npm start                             # servidor em http://localhost:3000
npm run start:panel -w frontend       # painel em http://localhost:4200/panel/
npm run start:player -w frontend      # aparelho em http://localhost:4201/play/
```

Para rodar como em produção, com um processo só:

```bash
npm run build
CLIENT_DIR=dist npm run serve      # site em http://localhost:3000, painel em /panel/ e aparelho em /play/
```

Testes:

```bash
npm run typecheck && npm test
./frontend/tools/legacy-chromium.sh   # baixa o Chromium 68, uma vez (Linux x64)
npm run build && npm run check:party
node backend/tools/load.ts         # carga no limite de salas; servidor com TRUST_PROXY=1
```

O `check:no-panel` joga em salas sem painel, com um aparelho em um Chromium atual, todos os jogos (cerca de 1 minuto).

O `check:site` abre o site público do celular à TV e confere todos os endereços do `sitemap.xml`.

O `check:party` joga uma festa inteira com 8 jogadores, ou 12 com `CHECK_PLAYERS=12`, no idioma de `CHECK_LANGUAGE` (`pt`, `en` ou `es`), com o painel no Chromium 68 e um aparelho em um Chromium atual. `CHECK_PART=1`, `2`, `3` ou `4` joga só uma das quatro partes, que podem rodar ao mesmo tempo.

## Estrutura

- `shared`: contrato entre servidor e clientes.
- `backend`: servidor das salas e as regras dos jogos. Tudo fica em memória.
- `frontend/projects/panel`: a tela que todos olham. Compatível a partir do Chromium 68 (LG webOS 5.x, 2020).
- `frontend/projects/player`: o que cada pessoa vê no próprio aparelho.
- `frontend/projects/site`: site público em HTML estático, sem JavaScript, nos três idiomas e com uma página por jogo. O `build:site` gera tudo a partir de `texts.mjs`, `games.mjs` e dos textos do app, com `sitemap.xml`, `robots.txt`, `llms.txt` e dados estruturados. Todo jogo novo precisa de uma entrada em `games.mjs`.
- `frontend/projects/client`: conexão com a sala e componentes usados pelos dois.
- `frontend/projects/client/games`: a miniatura de cada jogo, em SVG e com o nome do `GameId`. Todo jogo novo precisa da sua.
- `frontend/projects/client/avatars`: avatares em SVG, do [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) da Microsoft (licença MIT em `LICENSE.txt`). O `bot.svg`, só dos robôs, é nosso.
- `frontend/projects/client/reactions`: reações que passam pelo painel, desenhadas para o projeto.
- `frontend/projects/client/media`: vídeo mudo de cor lisa usado pelo `KeepAwake`.
- `frontend/projects/brand`: cores e fonte (Fredoka, licença OFL em `fonts/OFL.txt`).

O Angular 21 não dá suporte oficial ao Chromium 68. O `build:panel` converte o JavaScript e o CSS depois do build, e o CI barra qualquer mudança que quebre o painel.
