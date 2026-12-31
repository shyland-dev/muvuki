// O que mudou em cada versão, da mais nova para a mais antiga, em português, inglês e espanhol.
// Daqui saem a página do site, o `CHANGELOG.md`, a release no GitHub e o número da versão publicada.
// Versão nova: some uma entrada no topo e rode `npm run build:changelog -w frontend`.
export const CHANGELOG = [
  {
    version: 'v0.59',
    date: '2026-12-31',
    title: ['Stop por temas', 'Stop, one topic at a time', 'Basta por temas'],
    changes: [
      [
        'No Stop, a conferência mostra um tema por vez, com botões para avançar e voltar. Com até seis pessoas, todas as respostas do tema costumam caber na tela, sem rolar a página.',
        'In Stop, you check the answers one topic at a time, with buttons to move forward and back. With up to six people, every answer for the topic usually fits on the screen without scrolling.',
        'En Basta, la revisión muestra un tema a la vez, con botones para avanzar y volver. Con hasta seis personas, todas las respuestas del tema suelen caber en la pantalla, sin desplazar la página.',
      ],
      [
        'Em aparelhos de tela baixa, a jogada quase sempre aparece inteira, sem rolar a página, em mais de 20 jogos, como Sudoku, Detetive, Pane na Nave, Sumô e Blefe.',
        'On devices with a short screen, your whole move almost always fits without scrolling in over 20 games, such as Sudoku, Detective, Ship in Trouble, Sumo and Bluff.',
        'En dispositivos de pantalla baja, tu jugada se ve casi siempre entera, sin desplazar la página, en más de 20 juegos, como Sudoku, Detective, Nave en Apuros, Sumo y Farol.',
      ],
    ],
  },
  {
    version: 'v0.58',
    date: '2026-12-29',
    title: ['Tamanho no computador', 'Size on computers', 'Tamaño en la computadora'],
    changes: [
      [
        'No notebook e no desktop, textos, botões e espaços ficaram menores, e cabe bem mais em cada tela. Nos outros aparelhos e no painel, nada muda.',
        'On laptops and desktops, text, buttons and spacing are smaller, so much more fits on each screen. Other devices and the big screen stay the same.',
        'En portátiles y computadoras, los textos, botones y espacios son más pequeños, y cabe mucho más en cada pantalla. En los demás dispositivos y en el panel no cambia nada.',
      ],
    ],
  },
  {
    version: 'v0.57',
    date: '2026-12-29',
    title: ['Aparelho deitado', 'Sideways screens', 'Pantalla horizontal'],
    changes: [
      [
        'Com o aparelho deitado, a mesa, o desenho ou a cartela fica ao lado dos botões em mais de 20 jogos: a jogada quase sempre aparece inteira, sem rolar a página.',
        'With your device held sideways, the board, drawing or card sits beside the buttons in over 20 games: your whole move is almost always in view without scrolling.',
        'Con el dispositivo en horizontal, la mesa, el dibujo o el cartón queda al lado de los botones en más de 20 juegos: tu jugada se ve casi siempre entera, sin desplazar la página.',
      ],
      [
        'Cartas, peças de dominó, teclas e papel de desenho se ajustam à altura de telas baixas.',
        'Cards, domino tiles, keys and drawing paper adapt to the height of short screens.',
        'Cartas, fichas de dominó, teclas y papel de dibujo se ajustan a la altura de pantallas bajas.',
      ],
      [
        'Em aparelhos pequenos, os espaços encolhem, e a jogada aparece mais cedo na tela.',
        'On small devices the spacing shrinks, so your move shows up sooner on the screen.',
        'En dispositivos pequeños, los espacios se achican y tu jugada aparece antes en la pantalla.',
      ],
      [
        'Detetive, Quem Me Conhece?, Camiseta Campeã e Impostor cabem inteiros também em notebooks.',
        'Detective, Who Knows Me?, Shirt Showdown and Impostor fit whole on laptops too.',
        'Detective, ¿Quién Me Conoce?, Camiseta Campeona e Impostor también caben enteros en portátiles.',
      ],
    ],
  },
  {
    version: 'v0.56',
    date: '2026-12-29',
    title: ['Tema claro', 'Light theme', 'Tema claro'],
    changes: [
      [
        'Tema claro: escolha entre claro, escuro ou o do sistema em “Este aparelho”. O painel continua escuro.',
        'Light theme: pick light, dark or your system’s in “This device”. The big screen stays dark.',
        'Tema claro: elige claro, oscuro o el del sistema en “Este dispositivo”. El panel sigue oscuro.',
      ],
      [
        'Nomes compridos aparecem inteiros em todas as mesas de cartas e dados.',
        'Long names show in full at every card and dice table.',
        'Los nombres largos se ven enteros en todas las mesas de cartas y dados.',
      ],
      [
        'No painel, o Bingo mostra a cartela de cada um, e a Sequência, quanto cada um já repetiu.',
        'On the big screen, Bingo shows everyone’s card, and Sequence shows how far each person got.',
        'En el panel, el Bingo muestra el cartón de cada uno, y la Secuencia, cuánto repitió cada uno.',
      ],
      [
        'Em um painel em pé, como um tablet, os jogos crescem para usar melhor a tela.',
        'On an upright big screen, such as a tablet, games grow to make better use of the space.',
        'En un panel vertical, como una tablet, los juegos crecen para aprovechar mejor la pantalla.',
      ],
      [
        'Em notebooks, monitores e tablets deitados, os jogos usam a largura da tela: a jogada aparece quase sempre sem rolar a página. A faixa do topo fica sempre à vista.',
        'On laptops, monitors and tablets held sideways, games use the width of the screen: your move is almost always in view without scrolling. The top bar never leaves the screen.',
        'En portátiles, monitores y tablets en horizontal, los juegos usan el ancho de la pantalla: tu jugada se ve casi siempre sin desplazar la página. La barra de arriba está siempre a la vista.',
      ],
      [
        'Dardos e Boliche: a mira ficou mais leve e continua andando mesmo quando o navegador segura as animações.',
        'Darts and Bowling: the aim is lighter and keeps moving even when the browser holds animations back.',
        'Dardos y Bolos: la mira es más ligera y sigue moviéndose aunque el navegador frene las animaciones.',
      ],
      [
        'No computador, a música continua quando você vai para outra aba.',
        'On a computer, the music keeps playing when you switch to another tab.',
        'En la computadora, la música sigue cuando pasas a otra pestaña.',
      ],
      [
        'Mouse e teclado: tudo o que se clica mostra a mão e reage ao cursor, o campo de resposta já vem pronto para digitar, e Sudoku, Forca, Fuga e Minigolfe aceitam o teclado.',
        'Mouse and keyboard: everything clickable shows the hand and reacts to the cursor, answer fields are ready to type in, and Sudoku, Hangman, Escape and Mini Golf take the keyboard.',
        'Ratón y teclado: todo lo que se puede pulsar muestra la mano y reacciona al cursor, el campo de respuesta ya está listo para escribir, y Sudoku, Ahorcado, Escape y Minigolf aceptan el teclado.',
      ],
      [
        'Quedas de conexão: desenhos, sequências e quebra-cabeças feitos sem internet chegam na volta, e quem caiu não segura mais o Minigolfe.',
        'Dropped connections: drawings, sequences and puzzles made offline arrive when you are back, and whoever dropped no longer holds up Mini Golf.',
        'Caídas de conexión: los dibujos, secuencias y rompecabezas hechos sin internet llegan al volver, y quien se cayó ya no detiene el Minigolf.',
      ],
    ],
  },
  {
    version: 'v0.55',
    date: '2026-12-29',
    title: ['Ranking geral', 'All-time leaderboard', 'Ranking general'],
    changes: [
      [
        'Ranking de todos os tempos, além do mensal. Para ser justo com todos, os dois começam do zero nesta versão. Perfis e favoritos continuam.',
        'An all-time leaderboard besides the monthly one. To be fair to everyone, both start from zero in this version. Profiles and favorites stay.',
        'Ranking de todos los tiempos, además del mensual. Para ser justos con todos, los dos empiezan de cero en esta versión. Los perfiles y favoritos siguen.',
      ],
      [
        'O botão voltar do navegador agora fecha o que estiver aberto na sala ou pergunta antes de sair dela.',
        'The browser’s back button now closes whatever is open in the room, or asks before leaving it.',
        'El botón de volver del navegador ahora cierra lo que esté abierto en la sala o pregunta antes de salir.',
      ],
      [
        'O ícone de sair fica sempre no topo do aparelho, em vermelho, também no salão.',
        'The leave icon is always at the top of your device, in red, in the lobby too.',
        'El icono de salir está siempre arriba en tu dispositivo, en rojo, también en la sala de espera.',
      ],
      [
        'Depois de responder, a mesma marca de “Enviado” aparece no topo do aparelho em todos os jogos em que todos respondem juntos.',
        'After you answer, the same “Sent” mark shows at the top of your device in every game where everyone answers together.',
        'Después de responder, la misma marca de “Enviado” aparece arriba en tu dispositivo en todos los juegos en que todos responden a la vez.',
      ],
      [
        'Nomes longos quebram em duas linhas em vez de aparecer cortados.',
        'Long names wrap onto two lines instead of being cut off.',
        'Los nombres largos pasan a dos líneas en lugar de aparecer cortados.',
      ],
      [
        'O chat continua aberto, com o texto escrito, quando o jogo muda de tela. Tocar rápido em mais e menos nas regras conta cada toque.',
        'The chat stays open, with what you typed, when the game changes screens. Tapping plus and minus quickly in the rules counts every tap.',
        'El chat sigue abierto, con lo que escribiste, cuando el juego cambia de pantalla. Tocar rápido más y menos en las reglas cuenta cada toque.',
      ],
    ],
  },
  {
    version: 'v0.54',
    date: '2026-12-28',
    title: ['Mais leve', 'Lighter', 'Más ligero'],
    changes: [
      [
        'O painel trava bem menos: ele mede a tela no máximo uma vez por quadro, e a música é preparada aos poucos.',
        'The big screen stutters much less: it measures the page at most once per frame, and music is prepared little by little.',
        'El panel se traba mucho menos: mide la pantalla como máximo una vez por cuadro, y la música se prepara poco a poco.',
      ],
      [
        'Botão novo no topo do aparelho: cada pessoa escolhe as animações, as reações e, sem painel, a música e os efeitos do próprio aparelho.',
        'New button at the top of your device: everyone picks the animations, the reactions and, without a big screen, the music and sound effects of their own device.',
        'Botón nuevo arriba en tu dispositivo: cada persona elige las animaciones, las reacciones y, sin panel, la música y los efectos de su propio dispositivo.',
      ],
      [
        'O fundo do painel ficou mais leve e ganhou um ajuste só dele: dá para deixá-lo parado e manter as outras animações.',
        'The big screen background is lighter and has its own setting: keep it still and leave the other animations on.',
        'El fondo del panel es más ligero y tiene su propio ajuste: puedes dejarlo quieto y mantener las demás animaciones.',
      ],
      [
        'Prévias ao vivo mais fluidas: as peças do Deslize escorregam, e as casas das miniaturas acendem aos poucos.',
        'Smoother live previews: the tiles of the sliding puzzle glide, and the cells of the miniatures light up gradually.',
        'Vistas previas en vivo más fluidas: las piezas del juego de deslizar se mueven con suavidad, y las casillas de las miniaturas se encienden poco a poco.',
      ],
      [
        'Quando há versão nova, a tela mostra em quanto tempo ela entra, e no salão dá para apertar “Atualizar agora”. Ninguém perde sala, lugar nem pontos.',
        'When there is a new version, the screen shows how long until it arrives, and in the lobby you can press “Update now”. Nobody loses their room, seat or points.',
        'Cuando hay una versión nueva, la pantalla muestra cuánto falta para que llegue, y en la sala de espera se puede presionar “Actualizar ahora”. Nadie pierde la sala, el lugar ni los puntos.',
      ],
      [
        'Uma página aberta há muito tempo avisa que ficou antiga e oferece o botão para atualizar.',
        'A page left open for a long time tells you it is out of date and offers a button to update.',
        'Una página abierta hace mucho avisa que quedó antigua y ofrece el botón para actualizar.',
      ],
      [
        'Os cartões do painel voltam a ter o ícone do jogo ao fundo e o destaque no mais votado, e mostram quantas pessoas o jogo pede mesmo quando já há votos.',
        'The cards on the big screen have the game icon in the background and the highlight on the most voted game again, and show how many players a game needs even when it has votes.',
        'Las tarjetas del panel vuelven a tener el icono del juego al fondo y el destaque en el más votado, y muestran cuántas personas pide el juego aunque ya tenga votos.',
      ],
      [
        'Mais fácil de ler e de tocar: botões pequenos cresceram, e nomes e palavras apagados ficaram mais visíveis em vários jogos.',
        'Easier to read and tap: small buttons grew, and faded names and words are clearer in many games.',
        'Más fácil de leer y de tocar: los botones pequeños crecieron, y los nombres y palabras apagados se ven mejor en varios juegos.',
      ],
      [
        'Uma arte só em todos os jogos: casas do mesmo tamanho, com o mesmo canto, a mesma moldura e as mesmas cores.',
        'One art style in every game: even squares, with the same corners, the same frame and the same colors.',
        'Un solo estilo en todos los juegos: casillas del mismo tamaño, con la misma esquina, el mismo marco y los mismos colores.',
      ],
      [
        'Toque duplo sem querer não custa mais nada: não compra duas cartas, não gasta duas tentativas nem pula o guia do jogo.',
        'An accidental double tap no longer costs you: it does not draw two cards, use up two tries or skip the game guide.',
        'Un doble toque sin querer ya no cuesta nada: no pide dos cartas, no gasta dos intentos ni salta la guía del juego.',
      ],
      [
        'Em Verdade ou Mentira, mudar a certeza depois de responder agora vale. E um texto recusado continua no campo, para você só ajustar.',
        'In True or False, changing how sure you are after answering now counts. And a text that is refused stays in the field, so you only have to fix it.',
        'En Verdadero o Falso, cambiar la seguridad después de responder ahora vale. Y un texto rechazado queda en el campo, para que solo lo ajustes.',
      ],
    ],
  },
  {
    version: 'v0.53',
    date: '2026-12-28',
    title: ['Sair e voltar', 'Leave and come back', 'Salir y volver'],
    changes: [
      [
        'Não gostou do jogo? O botão de sair, no topo do aparelho, tira você só daquela partida: dá para assistir e voltar quando quiser.',
        'Not into the game? The leave button, at the top of your device, takes you out of that match only: you can watch and come back whenever you like.',
        '¿No te gustó el juego? El botón de salir, arriba en tu dispositivo, te saca solo de esa partida: puedes mirar y volver cuando quieras.',
      ],
      [
        'Também dá para sair da sala no meio do jogo. A partida se adapta a quem ficou e não espera a vez de quem saiu.',
        'You can also leave the room in the middle of a game. The match adapts to who stayed and never waits for the turn of who left.',
        'También puedes salir de la sala en medio del juego. La partida se adapta a quienes quedaron y no espera el turno de quien salió.',
      ],
      [
        'Os pontos de quem sai ficam guardados. Entrando de novo no mesmo aparelho, até com outro nome, a pessoa retoma a vaga e o placar.',
        'The points of who leaves are kept. Joining again on the same device, even with another name, brings back the seat and the score.',
        'Los puntos de quien sale quedan guardados. Al entrar de nuevo en el mismo dispositivo, incluso con otro nombre, recupera su lugar y sus puntos.',
      ],
      [
        'Se faltar gente para o jogo, a partida termina com os pontos feitos até ali, e a tela explica o motivo.',
        'If the game runs short of players, the match ends with the points so far, and the screen explains why.',
        'Si falta gente para el juego, la partida termina con los puntos hechos hasta ahí, y la pantalla explica el motivo.',
      ],
    ],
  },
  {
    version: 'v0.52',
    date: '2026-12-28',
    title: ['Jogadas firmes', 'Steady play', 'Jugadas firmes'],
    changes: [
      [
        'No General, os dados guardados não se soltam mais quando outra pessoa joga. O lance do Mentiroso e o acesso da sala tinham o mesmo problema.',
        'In Yacht Dice, the dice you keep no longer let go when someone else plays. Bids in Liar’s Dice and room access had the same problem.',
        'En Generala, los dados guardados ya no se sueltan cuando juega otra persona. La apuesta del Mentiroso y el acceso de la sala tenían el mismo problema.',
      ],
      [
        'O painel nunca mais passa da tela: com muita gente ou muitos votos, tudo se ajusta para caber.',
        'The panel never spills off the screen: with many people or votes, everything adjusts to fit.',
        'El panel ya no se sale de la pantalla: con mucha gente o muchos votos, todo se ajusta para caber.',
      ],
      [
        'A música não para mais entre uma tela e outra, e acompanha o clima de cada jogo.',
        'The music no longer stops between screens, and it follows the mood of each game.',
        'La música ya no se detiene entre pantallas y acompaña el ambiente de cada juego.',
      ],
      [
        'Tocar rápido na tela não dá mais zoom no aparelho.',
        'Tapping quickly no longer zooms the page on your device.',
        'Tocar rápido ya no hace zoom en el dispositivo.',
      ],
      [
        'O ranking recomeça todo mês e mostra também o mês passado. Perfis repetidos da mesma pessoa podem virar um só, com os pontos somados.',
        'The leaderboard restarts every month and also shows the last one. Repeated profiles of the same person can become one, with their points added up.',
        'El ranking empieza de nuevo cada mes y muestra también el anterior. Los perfiles repetidos de una persona pueden volverse uno, con los puntos sumados.',
      ],
      [
        'Na Cor Trocada, a palavra volta ao branco na hora da resposta.',
        'In Color Mix-Up, the word turns white when the answer is shown.',
        'En Color Cambiado, la palabra vuelve al blanco al mostrar la respuesta.',
      ],
    ],
  },
  {
    version: 'v0.51',
    date: '2026-12-28',
    title: ['Jogos favoritos', 'Favorite games', 'Juegos favoritos'],
    changes: [
      [
        'Toque na estrela de um jogo para guardá-lo nos favoritos. Eles ficam no seu perfil e aparecem em qualquer sala.',
        'Tap the star on a game to add it to your favorites. They stay in your profile and show up in any room.',
        'Toca la estrella de un juego para guardarlo en favoritos. Se quedan en tu perfil y aparecen en cualquier sala.',
      ],
      [
        'A busca acompanha a rolagem, perdoa erros de digitação e conhece outros nomes dos jogos.',
        'The search bar follows you as you scroll, forgives typos and knows other names for the games.',
        'La búsqueda te sigue al desplazarte, perdona errores al escribir y conoce otros nombres de los juegos.',
      ],
      [
        'Filtros rápidos à vista: favoritos, dá para jogar agora e ainda não jogados. A lista também pode ficar de A a Z.',
        'Quick filters in view: favorites, playable now and not played yet. The list can also go from A to Z.',
        'Filtros rápidos a la vista: favoritos, se puede jugar ahora y aún sin jugar. La lista también puede ir de la A a la Z.',
      ],
      [
        'Guia, partida e placar começam sempre no topo da tela, e o salão volta para onde você estava na lista.',
        'Guides, matches and scoreboards always start at the top of the screen, and the lobby returns to where you were in the list.',
        'La guía, la partida y el marcador empiezan siempre arriba, y la sala vuelve a donde estabas en la lista.',
      ],
      [
        'Cabeçalho do salão alinhado e botão de sair da sala em vermelho, com um segundo toque para confirmar.',
        'A tidier lobby header and a red leave button that asks for a second tap.',
        'Cabecera de la sala alineada y botón de salir en rojo, con un segundo toque para confirmar.',
      ],
    ],
  },
  {
    version: 'v0.50',
    date: '2026-12-28',
    title: ['Todo mundo acompanha', 'Everyone can follow', 'Todos siguen la partida'],
    changes: [
      [
        'Prévia ao vivo no painel: nos quebra-cabeças, um tabuleiro em miniatura por jogador. Onde daria para copiar a resposta, aparece só o progresso.',
        'Live previews on the board: puzzles show a small board for every player. Where it would give the answer away, only the progress is shown.',
        'Vista previa en vivo en el panel: en los rompecabezas, un tablero en miniatura por jugador. Donde se podría copiar la respuesta, solo aparece el progreso.',
      ],
      [
        'Modo espectador: quem foi eliminado ou terminou antes assiste aos outros no próprio aparelho.',
        'Spectator mode: players who are out or finish early watch the others on their own device.',
        'Modo espectador: quien queda fuera o termina antes mira a los demás en su propio dispositivo.',
      ],
      [
        'As reações também aparecem nos aparelhos, pequenas e na beirada. Cada um pode escondê-las na lista de pessoas.',
        'Reactions now show on every device too, small and at the edge. Anyone can hide them in the people list.',
        'Las reacciones también aparecen en los dispositivos, pequeñas y en el borde. Cada uno puede ocultarlas en la lista de personas.',
      ],
      [
        'Barras, copos, corredores e goleiros se movem com menos esforço da TV e do aparelho.',
        'Bars, cups, runners and goalkeepers move with less work for the TV and your device.',
        'Barras, vasos, corredores y porteros se mueven con menos esfuerzo del televisor y del dispositivo.',
      ],
    ],
  },
  {
    version: 'v0.49',
    date: '2026-12-27',
    title: ['Mais fácil de jogar', 'Easier to play', 'Más fácil de jugar'],
    changes: [
      [
        'Rabisco: quem desenha escolhe entre três palavras e pode pedir outras. Os palpites perto da resposta são avisados, aparecem letras de dica e as palavras anteriores ficam na tela.',
        'Drawing game: the artist picks one of three words and can ask for others. Close guesses are flagged, hint letters show up and earlier words stay on screen.',
        'Dibujo: quien dibuja elige entre tres palabras y puede pedir otras. Se avisa cuando un intento está cerca, aparecen letras de pista y las palabras anteriores quedan en pantalla.',
      ],
      [
        'Dá para trocar a resposta enquanto a rodada não fecha, e o que você estava digitando é enviado quando o tempo acaba.',
        'You can change your answer until the round closes, and whatever you were typing is sent when time runs out.',
        'Puedes cambiar la respuesta hasta que cierre la ronda, y lo que estabas escribiendo se envía al acabar el tiempo.',
      ],
      [
        'Desfazer em todos os quebra-cabeças, teclado colorido na Palavra Secreta e a última rodada de cartas à vista.',
        'Undo in every puzzle, a coloured keyboard in the secret word game and the last card trick in view.',
        'Deshacer en todos los rompecabezas, teclado de colores en la palabra secreta y la última baza a la vista.',
      ],
      [
        'Jogadas sem volta, como apostar tudo, pedem um segundo toque.',
        'Moves you cannot take back, such as going all in, ask for a second tap.',
        'Las jugadas sin vuelta atrás, como apostarlo todo, piden un segundo toque.',
      ],
      [
        'Página de novidades com o histórico de versões.',
        'A changelog page with the history of every version.',
        'Página de novedades con el historial de versiones.',
      ],
    ],
  },
  {
    version: 'v0.48',
    date: '2026-12-27',
    title: ['Animações mais leves', 'Lighter animations', 'Animaciones más ligeras'],
    changes: [
      [
        'Animações simplificadas, que pesam bem menos nas TVs.',
        'Simpler animations that are much easier on TVs.',
        'Animaciones simplificadas, mucho más ligeras en los televisores.',
      ],
      [
        'O dono pula a espera entre as rodadas e no fim do jogo.',
        'The host can skip the wait between rounds and at the end of a game.',
        'El anfitrión puede saltarse la espera entre rondas y al final del juego.',
      ],
      [
        'A música acelera quando o tempo está acabando.',
        'The music speeds up as time runs out.',
        'La música se acelera cuando se acaba el tiempo.',
      ],
    ],
  },
  {
    version: 'v0.47',
    date: '2026-12-27',
    title: ['Sons de cada jogo', 'Sounds for every game', 'Sonidos de cada juego'],
    changes: [
      [
        'Efeitos sonoros próprios para cada jogo e mais músicas.',
        'Themed sound effects for every game and more music.',
        'Efectos de sonido propios para cada juego y más músicas.',
      ],
    ],
  },
  {
    version: 'v0.46',
    date: '2026-12-27',
    title: ['Animações e chat na partida', 'Animations and in-game chat', 'Animaciones y chat'],
    changes: [
      [
        'Animações nas jogadas, com modo leve automático em telas mais lentas e controle do dono.',
        'Animated moves, with an automatic light mode on slower screens and a host setting.',
        'Jugadas animadas, con modo ligero automático en pantallas lentas y control del anfitrión.',
      ],
      [
        'O chat aparece no painel durante os jogos, com um aviso curto em cada aparelho.',
        'Chat shows on the board during games, with a short notice on every device.',
        'El chat aparece en el panel durante los juegos, con un aviso breve en cada dispositivo.',
      ],
    ],
  },
  {
    version: 'v0.45',
    date: '2026-12-27',
    title: ['Frascos e ranking no fim', 'Flasks and final ranking', 'Frascos y ranking final'],
    changes: [
      [
        'Jogo novo: separar líquidos coloridos em frascos.',
        'New game: sort coloured liquids into flasks.',
        'Juego nuevo: separar líquidos de colores en frascos.',
      ],
      [
        'Navegação igual em todas as páginas e ranking global no placar final.',
        'The same navigation on every page and the global ranking on the final scoreboard.',
        'La misma navegación en todas las páginas y el ranking global en el marcador final.',
      ],
    ],
  },
  {
    version: 'v0.44',
    date: '2026-12-27',
    title: ['Cem jogos', 'One hundred games', 'Cien juegos'],
    changes: [
      [
        '17 jogos novos, e o Muvuki chega a cem.',
        '17 new games bring Muvuki to one hundred.',
        '17 juegos nuevos, y Muvuki llega a cien.',
      ],
    ],
  },
  {
    version: 'v0.43',
    date: '2026-12-27',
    title: ['Salas públicas e ranking', 'Public rooms and ranking', 'Salas públicas y ranking'],
    changes: [
      [
        'Salas públicas ou com senha, e filtros do salão que ficam guardados.',
        'Public or password-protected rooms, and lobby filters that are remembered.',
        'Salas públicas o con contraseña, y filtros del salón que se recuerdan.',
      ],
      [
        'Perfil no aparelho, sem cadastro, e ranking global.',
        'A profile kept on your device, with no sign-up, and a global ranking.',
        'Perfil en el dispositivo, sin registro, y ranking global.',
      ],
    ],
  },
  {
    version: 'v0.41',
    date: '2026-12-27',
    title: ['Mais cartas e boliche', 'More cards and bowling', 'Más cartas y bolos'],
    changes: [
      [
        'Copas, Duvido, Mico, cartas de combinação, bríscola, boliche e resta um.',
        'Hearts, cheat, old maid, rummy, briscola, bowling and peg solitaire.',
        'Corazones, mentiroso de cartas, la solterona, rummy, brisca, bolos y solitario de clavijas.',
      ],
    ],
  },
  {
    version: 'v0.40',
    date: '2026-12-27',
    title: ['Clássicos de mesa', 'Tabletop classics', 'Clásicos de mesa'],
    changes: [
      [
        'Truco, pôquer, minigolfe, presidente, dados, porrinha, ludo, mancala, pênaltis, burro, bingo, forca, trilha e dardos.',
        'Truco, poker, mini golf, president, dice games, matchsticks, ludo, mancala, penalty kicks, donkey, bingo, hangman, nine men’s morris and darts.',
        'Truco, póker, minigolf, presidente, dados, palitos, parchís, mancala, penaltis, burro, bingo, ahorcado, molino y dardos.',
      ],
    ],
  },
  {
    version: 'v0.36',
    date: '2026-12-27',
    title: ['Xadrez, damas e reversi', 'Chess, checkers and reversi', 'Ajedrez, damas y reversi'],
    changes: [
      ['Três tabuleiros clássicos.', 'Three classic board games.', 'Tres tableros clásicos.'],
      [
        'O chat fica acima do teclado, e TVs pequenas já começam com efeitos leves.',
        'Chat stays above the keyboard, and small TVs start with light effects.',
        'El chat queda encima del teclado, y los televisores pequeños empiezan con efectos ligeros.',
      ],
    ],
  },
  {
    version: 'v0.34',
    date: '2026-12-27',
    title: ['Chat e assistir ao vivo', 'Chat and live viewing', 'Chat y ver en vivo'],
    changes: [
      [
        'Chat da sala, voto para jogar de novo e busca de jogos.',
        'Room chat, replay votes and game search.',
        'Chat de la sala, voto para repetir y búsqueda de juegos.',
      ],
      [
        'Quem chega no meio assiste à partida no próprio aparelho.',
        'Latecomers watch the match on their own device.',
        'Quien llega a mitad de partida la ve en su propio dispositivo.',
      ],
      [
        'Jogos novos: Caverna Maldita, Ponte de Vidro e Só Eu!',
        'New games: a cursed cave, a glass bridge and unique numbers.',
        'Juegos nuevos: la cueva maldita, el puente de cristal y números únicos.',
      ],
    ],
  },
  {
    version: 'v0.32',
    date: '2026-12-27',
    title: ['Histórias e camisetas', 'Tales and shirts', 'Historias y camisetas'],
    changes: [
      [
        'Jogos novos: Mil Histórias e Camiseta Campeã.',
        'New games: one about picture tales and one about T-shirt battles.',
        'Juegos nuevos: uno de historias con cartas y otro de duelos de camisetas.',
      ],
      [
        'Painel mais leve para TVs fracas e conexão mais estável.',
        'A lighter board for weak TVs and more reliable connections.',
        'Panel más ligero para televisores modestos y conexión más estable.',
      ],
    ],
  },
  {
    version: 'v0.30',
    date: '2026-12-27',
    title: ['É a sua vez', 'Your turn', 'Es tu turno'],
    changes: [
      [
        'Uma borda colorida mostra quando é a sua vez.',
        'A coloured frame shows when it is your turn.',
        'Un borde de color muestra cuándo es tu turno.',
      ],
      [
        'Placar que explica cada ponto, tela cheia e o Jogo da Velha Supremo.',
        'Scores that explain every point, full screen and ultimate tic-tac-toe.',
        'Marcador que explica cada punto, pantalla completa y el tres en raya definitivo.',
      ],
    ],
  },
  {
    version: 'v0.29',
    date: '2026-12-27',
    title: ['Dez jogos de festa', 'Ten party games', 'Diez juegos de fiesta'],
    changes: [
      [
        'Dez jogos novos para a festa.',
        'Ten new party games.',
        'Diez juegos nuevos para la fiesta.',
      ],
      [
        'Links compartilhados mostram uma prévia do Muvuki.',
        'Shared links show a preview of Muvuki.',
        'Los enlaces compartidos muestran una vista previa de Muvuki.',
      ],
    ],
  },
  {
    version: 'v0.28',
    date: '2026-12-27',
    title: ['Jogar sem painel', 'Play without a big screen', 'Jugar sin panel'],
    changes: [
      [
        'Salas só com os aparelhos, sem precisar de uma tela grande.',
        'Rooms that only need your devices, no big screen required.',
        'Salas solo con los dispositivos, sin necesidad de una pantalla grande.',
      ],
      [
        'Site público com uma página para cada jogo.',
        'A public site with a page for every game.',
        'Sitio público con una página para cada juego.',
      ],
    ],
  },
  {
    version: 'v0.27',
    date: '2026-12-26',
    title: ['Guias ilustrados', 'Illustrated guides', 'Guías ilustradas'],
    changes: [
      [
        'Um ícone para cada jogo, guias com mais desenhos e um salão que se adapta a qualquer tela.',
        'An icon for every game, richer guides and a lobby that adapts to any screen.',
        'Un icono para cada juego, guías con más dibujos y un salón que se adapta a cualquier pantalla.',
      ],
    ],
  },
  {
    version: 'v0.26',
    date: '2026-12-26',
    title: ['Tabuleiros', 'Board games', 'Tableros'],
    changes: [
      [
        'Magnata, Leilão, Detetive, Caça ao Tesouro, Dominó, Corrida Maluca, Sumô e Batalha Naval.',
        'Tycoon, auction, detective, treasure hunt, dominoes, wacky race, sumo and sea battle.',
        'Magnate, subasta, detective, búsqueda del tesoro, dominó, carrera loca, sumo y batalla naval.',
      ],
      [
        'A Palavra Secreta confere se a palavra existe no idioma da sala.',
        'The secret word game checks that the word exists in the language of the room.',
        'La palabra secreta comprueba que la palabra exista en el idioma de la sala.',
      ],
    ],
  },
  {
    version: 'v0.24',
    date: '2026-12-26',
    title: ['Duelos e cooperação', 'Duels and co-op', 'Duelos y cooperación'],
    changes: [
      [
        'Duelo, Pedra Papel Tesoura, Espiões, Nave em Apuros, Labirinto, Sem Palavras, Quatro em Linha e Conquista.',
        'Duel, rock paper scissors, spies, a ship in trouble, a maze, a silent game, four in a row and conquest.',
        'Duelo, piedra papel o tijera, espías, nave en apuros, laberinto, juego en silencio, cuatro en raya y conquista.',
      ],
    ],
  },
  {
    version: 'v0.20',
    date: '2026-12-26',
    title: [
      'Salas maiores e plateia',
      'Bigger rooms and an audience',
      'Salas más grandes y público',
    ],
    changes: [
      [
        'Até 12 jogadores por sala, plateia que reage e aposta, e prêmios da festa.',
        'Up to 12 players per room, an audience that reacts and bets, and party awards.',
        'Hasta 12 jugadores por sala, público que reacciona y apuesta, y premios de la fiesta.',
      ],
      [
        'Jogo de fuga, cabo de guerra, jogos de conversa e perguntas da casa.',
        'An escape game, tug of war, talking games and your own house questions.',
        'Juego de escape, tira y afloja, juegos de conversación y preguntas de la casa.',
      ],
    ],
  },
  {
    version: 'v0.18',
    date: '2026-12-26',
    title: ['Times, robôs e chefão', 'Teams, robots and a boss', 'Equipos, robots y un jefe'],
    changes: [
      [
        'Times, reações, desenho e perguntas sobre a turma.',
        'Teams, reactions, a drawing game and questions about your friends.',
        'Equipos, reacciones, dibujo y preguntas sobre el grupo.',
      ],
      [
        'Robôs completam o grupo, e todos juntos enfrentam um chefão.',
        'Robots fill the group, and everyone can take on a boss together.',
        'Los robots completan el grupo, y todos juntos se enfrentan a un jefe.',
      ],
    ],
  },
  {
    version: 'v0.16',
    date: '2026-12-26',
    title: ['Festa sem interrupção', 'No interruptions', 'Fiesta sin interrupciones'],
    changes: [
      [
        'Uma versão nova entra sem derrubar a festa: a partida termina, e a sala continua de onde estava.',
        'New versions arrive without ending the party: the match finishes and the room carries on.',
        'Las versiones nuevas llegan sin cortar la fiesta: la partida termina y la sala continúa.',
      ],
      [
        'As perguntas não se repetem de uma festa para outra.',
        'Questions do not repeat from one party to the next.',
        'Las preguntas no se repiten de una fiesta a otra.',
      ],
    ],
  },
  {
    version: 'v0.13',
    date: '2026-12-26',
    title: ['Música e destaques', 'Music and highlights', 'Música y momentos destacados'],
    changes: [
      [
        'Música e efeitos sonoros no painel, e destaques de cada jogador no placar.',
        'Music and sound effects on the board, and highlights for every player on the scoreboard.',
        'Música y efectos de sonido en el panel, y lo mejor de cada jugador en el marcador.',
      ],
      [
        'O painel mostra quem caiu e quanto tempo a vaga fica guardada.',
        'The board shows who dropped out and how long their seat is kept.',
        'El panel muestra quién se desconectó y cuánto tiempo se guarda su lugar.',
      ],
    ],
  },
  {
    version: 'v0.11',
    date: '2026-12-26',
    title: ['Torneio', 'Tournament', 'Torneo'],
    changes: [
      [
        'Torneio com vários jogos em sequência, jogo aleatório e início automático.',
        'A tournament of several games in a row, a random game and automatic start.',
        'Torneo con varios juegos seguidos, juego aleatorio e inicio automático.',
      ],
      [
        'Logo do Muvuki, e a TV não apaga mais no meio da festa.',
        'The Muvuki logo, and the TV no longer goes to sleep mid-party.',
        'El logo de Muvuki, y el televisor ya no se apaga en plena fiesta.',
      ],
    ],
  },
  {
    version: 'v0.9',
    date: '2026-12-26',
    title: ['Dezenove jogos', 'Nineteen games', 'Diecinueve juegos'],
    changes: [
      [
        'Sete jogos novos, entre eles Blefe, Memória e Bomba-Relógio.',
        'Seven new games, including bluffing, memory and a time bomb.',
        'Siete juegos nuevos, entre ellos uno de faroles, memoria y una bomba de tiempo.',
      ],
      [
        'Guia ilustrado antes de cada jogo, jogar de novo, ajustes do dono e histórico de partidas.',
        'An illustrated guide before each game, play again, host settings and match history.',
        'Guía ilustrada antes de cada juego, jugar otra vez, ajustes del anfitrión e historial de partidas.',
      ],
    ],
  },
  {
    version: 'v0.6',
    date: '2026-12-25',
    title: ['Três idiomas', 'Three languages', 'Tres idiomas'],
    changes: [
      [
        'Português, inglês e espanhol, com perguntas e palavras em cada idioma.',
        'Portuguese, English and Spanish, with questions and words in each language.',
        'Portugués, inglés y español, con preguntas y palabras en cada idioma.',
      ],
      [
        'Nove jogos novos, e quem responde certo primeiro ganha mais pontos.',
        'Nine new games, and the first right answer earns more points.',
        'Nueve juegos nuevos, y quien acierta primero gana más puntos.',
      ],
    ],
  },
  {
    version: 'v0.1',
    date: '2026-12-25',
    title: ['A primeira festa', 'The first party', 'La primera fiesta'],
    changes: [
      [
        'Sala com QR Code, painel na TV, aparelhos como controle e três jogos: Palpite, Impostor e Reflexo.',
        'A room with a QR code, a board on the TV, devices as controllers and three games: guessing, impostor and reflexes.',
        'Sala con código QR, panel en el televisor, dispositivos como mando y tres juegos: apuestas, impostor y reflejos.',
      ],
    ],
  },
];
