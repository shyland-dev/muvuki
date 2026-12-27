import { OLD_MAID } from '@muvuki/shared';
import type { ColorCard, GameId, Localized, Sea, SuitCard } from '@muvuki/shared';
import { BINGO_ART, FISH, mancalaArt, millArt, superBoard, tableArt, type Art } from './guide-art';

/** Uma situação do jogo: as peças, da esquerda para a direita, e o que acontece. */
export interface Scene {
  /** Texto: um sinal entre as peças. `>` vira uma seta. */
  readonly art: readonly (Art | string)[];
  readonly text: Localized<string>;
  /** Jogada que vale ou que dá errado. Sem isso, é só uma explicação. */
  readonly ok?: boolean;
}

const say = (art: Scene['art'], pt: string, en: string, es: string): Scene => ({
  art,
  text: { pt, en, es },
});
const yes = (...scene: Parameters<typeof say>): Scene => ({ ...say(...scene), ok: true });
const no = (...scene: Parameters<typeof say>): Scene => ({ ...say(...scene), ok: false });

const hand = (...ranks: number[]): Art => ({
  suits: ranks.map((rank, index): SuitCard => ({ rank, suit: index % 4 })),
});
const suits = (...cards: readonly (readonly [number, number] | null)[]): Art => ({
  suits: cards.map((item) => item && { rank: item[0], suit: item[1] }),
});
const card = (value: ColorCard['value'], color: number | null): Art => ({
  cards: [{ id: 0, value, color }],
});
const people = (bubbles: readonly string[], best?: number): Art =>
  best === undefined ? { bubbles } : { bubbles, best };
const grid = (...rows: string[]): Art => ({ grid: rows });
const tiles = (...pairs: [number, number][]): Art => ({
  dominoes: pairs.map(([a, b]) => ({ a, b })),
});
const sea = (shots: Sea['shots'], ships: Sea['ships'] = []): Art => ({
  sea: { shots, ships, left: 1 },
});
const dice = (values: readonly number[], lit: readonly number[] = []): Art => ({
  dice: values,
  lit,
});
const SUM: Art = { options: ['54', '56', '63', '58'], right: 1 };
const LETTERS: Art = { options: ['A', 'B', 'C', 'D'], right: 2 };

const FASTER = say(
  [people(['+150', '+125', '0'], 0)],
  'Acertar vale 100, e quem toca antes ganha até 50 a mais.',
  'A right answer is worth 100, plus up to 50 for speed.',
  'Acertar vale 100, y quien toca antes gana hasta 50 más.',
);
const GUESS_AWAY = say(
  [people(['?', '0', '?'])],
  'Errar não tira pontos. Na dúvida, chute!',
  'A wrong answer costs nothing. Not sure? Guess!',
  'Fallar no quita puntos. ¿Dudas? ¡Arriesga!',
);

const REGIONS = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 2, 3, 2, 3, 3, 3];
const queens = (cells: readonly number[], wrong: readonly number[] = []): Art => ({
  regions: REGIONS,
  queens: cells,
  wrong,
});

export const SCENES: Record<GameId, readonly Scene[]> = {
  stop: [
    yes(
      [{ text: 'B' }, '>', people(['Bia', 'Bola', 'Bolo'])],
      'Só vale o que começa com a letra sorteada.',
      'Only answers that start with the letter count.',
      'Solo vale lo que empieza con la letra.',
    ),
    say(
      [people(['+60', '+40', '+20'], 0)],
      '60 se só você respondeu, 40 se ninguém repetiu e 20 se repetiram.',
      '60 if only you answered, 40 if nobody repeated it and 20 if someone did.',
      '60 si solo tú respondiste, 40 si nadie la repitió y 20 si la repitieron.',
    ),
    no(
      [people(['?', '×', '×'])],
      'Mais da metade dos outros rejeitou: a resposta cai.',
      'More than half of the others rejected it: the answer is out.',
      'Más de la mitad de los demás la rechazó: la respuesta cae.',
    ),
  ],
  shirts: [
    say(
      [{ drawing: FISH }, { text: '“...”' }, '>', { shirt: '...' }],
      'Você recebe desenhos e frases dos outros. A graça está na combinação.',
      'You get drawings and lines made by others. The fun is in how you combine them.',
      'Recibes dibujos y frases de los demás. La gracia está en la combinación.',
    ),
    say(
      [people(['+60', '+20', '+20'], 0)],
      'Cada duelo vale até 60 para quem montou e 20 para cada autor, conforme os votos.',
      'Each duel is worth up to 60 to the maker and 20 to each author, depending on the votes.',
      'Cada duelo vale hasta 60 para quien la armó y 20 para cada autor, según los votos.',
    ),
    say(
      [{ shirt: '...' }, people(['+100'], 0)],
      'Quem vence continua e enfrenta a próxima. A última de pé ganha 100, e os autores, 50 cada.',
      'The winner stays and faces the next one. The last one standing earns 100, and its authors 50 each.',
      'La que gana sigue y enfrenta a la próxima. La última en pie gana 100, y sus autores, 50 cada uno.',
    ),
  ],
  tales: [
    yes(
      [{ tales: [44] }, '>', people(['“Olá?”'])],
      'Boa pista: faz pensar na carta, mas também serve para outras.',
      'A good clue: it brings the card to mind but could fit others too.',
      'Buena pista: hace pensar en la carta, pero también sirve para otras.',
    ),
    no(
      [people(['✓', '✓', '✓']), '>', people(['0'])],
      'Todos acharam: fácil demais. Quem contou fica sem pontos, e os outros ganham 50.',
      'Everyone found it: too easy. The storyteller gets nothing and the others get 50.',
      'Todos la encontraron: muy fácil. Quien contó no gana nada, y los demás ganan 50.',
    ),
    no(
      [people(['×', '×', '×']), '>', people(['0'])],
      'Ninguém achou: difícil demais. Também não vale para quem contou.',
      'Nobody found it: too hard. The storyteller gets nothing either.',
      'Nadie la encontró: muy difícil. Tampoco vale para quien contó.',
    ),
    yes(
      [{ tales: [9], best: 0 }, people(['+30', '+30'])],
      'Cada voto na sua carta vale 30 pontos.',
      'Each vote for your card is worth 30 points.',
      'Cada voto por tu carta vale 30 puntos.',
    ),
  ],
  quips: [
    yes(
      [people(['A?', 'B!', 'C?'], 1)],
      'Responda com a primeira bobagem que vier. Ninguém sabe quem escreveu.',
      'Answer with the first silly thing you think of. Nobody knows who wrote it.',
      'Responde con la primera tontería que se te ocurra. Nadie sabe quién la escribió.',
    ),
    yes(
      [people(['+50', '+50', '+100'], 2)],
      'Cada voto vale 50, e a frase mais votada ganha mais 100.',
      'Each vote is worth 50, and the favorite gets 100 more.',
      'Cada voto vale 50, y la frase más votada gana 100 más.',
    ),
    no(
      [people(['+1']), '>', people(['×'])],
      'Não dá para votar na própria frase.',
      'You cannot vote for your own line.',
      'No puedes votar por tu propia frase.',
    ),
  ],
  groups: [
    yes(
      [{ inks: [1, 1, 1, 1] }, '+40'],
      'Quatro do mesmo grupo: 40 pontos, e elas saem da mesa.',
      'Four of a kind: 40 points, and they leave the board.',
      'Cuatro del mismo grupo: 40 puntos, y salen del tablero.',
    ),
    no(
      [{ inks: [1, 1, 1, 3] }],
      'Quase! O jogo avisa quando três combinam. Cada erro gasta uma das quatro chances.',
      'So close! The game tells you when three match. Each mistake costs one of four chances.',
      '¡Casi! El juego avisa si tres combinan. Cada error gasta una de las cuatro oportunidades.',
    ),
    say(
      [{ text: 'ROSA' }, '>', { inks: [0] }, '?', { inks: [3] }],
      'Algumas palavras cabem em dois grupos. Comece pelo grupo mais certo.',
      'Some words fit two groups. Start with the one you are sure of.',
      'Algunas palabras caben en dos grupos. Empieza por el más seguro.',
    ),
  ],
  queens: [
    yes(
      [queens([1, 7, 8, 14])],
      'Uma rainha em cada linha, em cada coluna e em cada cor.',
      'One queen in every row, every column and every color.',
      'Una reina en cada fila, en cada columna y en cada color.',
    ),
    no(
      [queens([1, 6], [1, 6]), '×', queens([5, 10], [5, 10])],
      'Rainhas não podem se encostar, nem na diagonal.',
      'Queens cannot touch, not even diagonally.',
      'Las reinas no pueden tocarse, ni en diagonal.',
    ),
    FASTER,
  ],
  mimic: [
    yes(
      [people(['...', 'Zumbi?', '!'], 0)],
      'Use o corpo inteiro. O seu time grita os palpites.',
      'Use your whole body. Your team shouts the guesses.',
      'Usa todo el cuerpo. Tu equipo grita las respuestas.',
    ),
    no(
      [people(['Ei!', '!'], 1)],
      'Falou ou fez som? O time rival toca no botão, e a carta se perde.',
      'Spoke or made a sound? The other team hits the button and the card is lost.',
      '¿Habló o hizo un sonido? El otro equipo toca el botón y se pierde la carta.',
    ),
    say(
      [people(['+30', '+30'], 0)],
      'Cada acerto vale 30 para todos do time. Pular não custa pontos, só tempo.',
      'Each right guess is worth 30 for the whole team. Skipping only costs time.',
      'Cada acierto vale 30 para todo el equipo. Pasar no cuesta puntos, solo tiempo.',
    ),
  ],
  whoami: [
    yes(
      [people(['?', '!', '...'], 0)],
      'Pergunte: sou de verdade? Uso capa? O seu time responde.',
      'Ask away: am I real? Do I wear a cape? Your team answers.',
      'Pregunta: ¿soy real? ¿Llevo capa? Tu equipo responde.',
    ),
    no(
      [people(['?', 'Batman'], 1)],
      'O time não pode dizer o nome, nem um pedaço dele.',
      'Your team cannot say the name, not even part of it.',
      'Tu equipo no puede decir el nombre, ni una parte.',
    ),
    say(
      [people(['Batman!', '✓'], 0)],
      'Acertou? Quem deu a dica confirma no aparelho, e vem outra pessoa.',
      'Got it? Whoever gave the hint confirms on their device and a new name comes up.',
      '¿Acertaste? Quien dio la pista confirma en el dispositivo y sale otro nombre.',
    ),
  ],
  suns: [
    yes(
      [{ sky: [1, 1, 2, 2, 1, 2, 2, 1, 1] }],
      'Dois iguais seguidos pode.',
      'Two alike in a row is fine.',
      'Dos iguales seguidos se puede.',
    ),
    no(
      [{ sky: [1, 1, 1, 2, 0, 0, 0, 0, 0], wrong: [0, 1, 2] }],
      'Três iguais seguidos não pode, nem em linha nem em coluna.',
      'Three alike in a row is not, across or down.',
      'Tres iguales seguidos no, ni en fila ni en columna.',
    ),
    FASTER,
  ],
  sudoku: [
    yes(
      [{ digits: [4, 1, 6, 2, 5, 3] }],
      'Um bloco completo: de 1 a 6, sem repetir.',
      'A complete block: 1 to 6, no repeats.',
      'Un bloque completo: del 1 al 6, sin repetir.',
    ),
    no(
      [{ digits: [4, 1, 6, 4, 0, 3], wrong: [0, 3] }],
      'O 4 já está no bloco. O jogo pinta de vermelho o que se repete.',
      'The 4 is already in the block. Repeats turn red.',
      'El 4 ya está en el bloque. Lo repetido se pinta de rojo.',
    ),
    FASTER,
  ],
  slide: [
    say(
      [{ slide: [1, 2, 3, 4, 5, 6, 0, 7, 8] }, '>', { slide: [1, 2, 3, 4, 5, 6, 7, 8, 0] }],
      'Toque no 8: ele empurra o 7 junto, em um toque só.',
      'Tap the 8: it pushes the 7 along, in a single tap.',
      'Toca el 8: empuja también al 7, de un solo toque.',
    ),
    say(
      [{ slide: [1, 2, 3, 7, 0, 4, 8, 6, 5] }],
      'Comece pela linha de cima e não mexa mais nela.',
      'Start with the top row, then leave it alone.',
      'Empieza por la fila de arriba y no la muevas más.',
    ),
    FASTER,
  ],
  pipes: [
    yes(
      [{ pipes: [6, 10, 8, 5, 6, 8, 3, 11, 8] }],
      'Tudo azul e nenhuma ponta solta: pronto.',
      'All blue and no loose ends: done.',
      'Todo azul y sin puntas sueltas: listo.',
    ),
    no(
      [{ pipes: [6, 10, 8, 5, 6, 8, 3, 11, 1] }],
      'O último cano ficou de fora. Gire até ele encostar no vizinho.',
      'The last pipe is left out. Turn it until it meets its neighbor.',
      'El último caño quedó afuera. Gíralo hasta que toque al vecino.',
    ),
    FASTER,
  ],
  flasks: [
    yes(
      [{ flasks: [1, 2, 2, 0, 4, 2, 0, 0], from: 0 }, '>', { flasks: [1, 0, 0, 0, 4, 2, 2, 2] }],
      'O azul cai sobre o azul, e os dois níveis vão juntos.',
      'Blue goes on top of blue, and both layers pour together.',
      'El azul cae sobre el azul, y los dos niveles van juntos.',
    ),
    no(
      [{ flasks: [2, 1, 1, 0, 1, 4, 0, 0], from: 0 }],
      'Vermelho não entra sobre amarelo. Procure a mesma cor ou um frasco vazio.',
      'Red cannot go on yellow. Look for the same color or an empty flask.',
      'El rojo no entra sobre el amarillo. Busca el mismo color o un frasco vacío.',
    ),
    FASTER,
  ],
  code: [
    say(
      [{ code: [0, 1, 5, 2], exact: 1, near: 1 }],
      'Bolinha cheia: um está no lugar certo. Bolinha vazia: outro existe, mas em outro lugar.',
      'Filled dot: one is in the right place. Hollow dot: another one belongs elsewhere.',
      'Punto lleno: uno está en su lugar. Punto vacío: otro existe, pero en otro lugar.',
    ),
    say(
      [{ code: [4, 4, 4, 4], exact: 0, near: 0 }],
      'Nenhuma bolinha também ajuda: esse símbolo não está na senha.',
      'No dots at all also helps: that symbol is not in the code.',
      'Ningún punto también ayuda: ese símbolo no está en la clave.',
    ),
    FASTER,
  ],
  path: [
    yes(
      [{ side: 3, numbers: [0, 4, 6], route: [0, 1, 2, 5, 8, 7, 4, 3, 6] }],
      'Todas as casas cheias, e os números em ordem.',
      'Every square covered, and the numbers in order.',
      'Todas las casillas llenas y los números en orden.',
    ),
    no(
      [{ side: 3, numbers: [0, 4, 6], route: [0, 1, 4, 3, 6] }],
      'Chegou ao fim, mas sobraram casas vazias.',
      'Reached the end, but some squares are still empty.',
      'Llegó al final, pero quedaron casillas vacías.',
    ),
    FASTER,
  ],
  telephone: [
    say(
      [{ drawing: FISH }, '>', people(['?'])],
      'Desenhe só o que leu ou escreva só o que viu. Vale ser literal!',
      'Draw only what you read, or write only what you see. Be literal!',
      'Dibuja solo lo que leíste o escribe solo lo que ves. ¡Sé literal!',
    ),
    no(
      [{ text: 'ABC' }],
      'Não vale escrever no desenho.',
      'No writing inside the drawing.',
      'No vale escribir en el dibujo.',
    ),
    say(
      [people(['+50', '+100', '0'], 1)],
      'No fim de cada álbum, cada voto vale 50 para quem fez aquele passo.',
      'After each album, every vote is worth 50 to whoever made that step.',
      'Al final de cada álbum, cada voto vale 50 para quien hizo ese paso.',
    ),
  ],
  taboo: [
    yes(
      [people(['...', 'Sol?', '!'], 0)],
      'Explique com outras palavras. Seu time grita os palpites.',
      'Explain it in other words. Your team shouts the guesses.',
      'Explica con otras palabras. Tu equipo grita las respuestas.',
    ),
    no(
      [people(['×', '!'], 1)],
      'Disse uma palavra proibida? O time rival toca no botão, e a carta se perde.',
      'Said a forbidden word? The other team hits the button and the card is lost.',
      '¿Dijiste una palabra prohibida? El otro equipo toca el botón y se pierde la carta.',
    ),
    say(
      [people(['+30', '+30'], 0)],
      'Cada acerto vale 30 para todos do time. Pular não custa pontos, só tempo.',
      'Each right guess gives the whole team 30. Skipping costs only time.',
      'Cada acierto da 30 a todo el equipo. Pasar solo cuesta tiempo.',
    ),
  ],
  guess: [
    yes(
      [people(['120', '200', '350'], 1)],
      'A resposta é 210: o panda disse 200 e chegou mais perto.',
      'The answer is 210: the panda said 200 and got closest.',
      'La respuesta es 210: el panda dijo 200 y quedó más cerca.',
    ),
    say(
      [people(['190', '215'], 1), '=', '210'],
      'Passar da resposta não elimina: só importa a distância.',
      'Going over is fine: only the distance matters.',
      'Pasarse no elimina: solo importa la distancia.',
    ),
    say(
      [people(['200', '200'], 0)],
      'Palpites iguais: fica na frente quem mandou antes.',
      'Same guess: whoever sent it first ranks higher.',
      'Respuestas iguales: va delante quien envió antes.',
    ),
  ],
  quiz: [
    yes(
      [LETTERS, '+100'],
      'Só uma opção está certa. O toque é definitivo.',
      'Only one option is right. Your tap is final.',
      'Solo una opción es correcta. No se puede cambiar.',
    ),
    FASTER,
    GUESS_AWAY,
  ],
  lastcard: [
    yes(
      [card('5', 0), '>', card('9', 0)],
      'Mesma cor: pode jogar.',
      'Same color: you can play it.',
      'Mismo color: puedes jugarla.',
    ),
    yes(
      [card('5', 0), '>', card('5', 1)],
      'Mesmo número: pode, e agora vale o azul.',
      'Same number: go ahead, and now blue counts.',
      'Mismo número: puedes, y ahora vale el azul.',
    ),
    no(
      [card('5', 0), '>', card('8', 1)],
      'Nem a cor nem o número batem: compre uma carta.',
      'Neither color nor number match: draw a card.',
      'No coincide ni color ni número: roba una carta.',
    ),
    say(
      [card('draw2', 0), '>', people(['+2'])],
      'Comprar 2: a próxima pessoa compra duas e perde a vez.',
      'Draw 2: the next player draws two and loses a turn.',
      'Robar 2: la siguiente persona roba dos y pierde el turno.',
    ),
    say(
      [card('skip', 2), card('reverse', 3)],
      'Uma pula a vez da próxima pessoa. A outra inverte o sentido.',
      'One skips the next player. The other flips the direction.',
      'Una salta a la siguiente persona. La otra invierte el sentido.',
    ),
    say(
      [card('wild4', null), '>', { inks: [0, 1, 2, 3] }],
      'Curinga: entra em qualquer carta, e você escolhe a cor.',
      'Wild: goes on any card, and you pick the color.',
      'Comodín: va sobre cualquier carta, y tú eliges el color.',
    ),
  ],
  golf: [
    say(
      [people(['←']), '>', people(['→'])],
      'Como um estilingue: arraste para trás, e a bola vai para a frente. Quanto mais longe, mais forte.',
      'Like a slingshot: drag back and the ball goes forward. The farther, the harder.',
      'Como una resortera: arrastra hacia atrás y la bola va hacia adelante. Cuanto más lejos, más fuerte.',
    ),
    yes(
      [people(['1', '2', '3', '4', '5', '6'], 0)],
      'Você tem 6 tacadas por buraco. Acertar em 1 vale 150 pontos, e em 6, 20.',
      'You get 6 strokes per hole. In 1 is worth 150 points, in 6, 20.',
      'Tienes 6 golpes por hoyo. En 1 vale 150 puntos, y en 6, 20.',
    ),
    no(
      [people(['+1'])],
      'Na água, a bola volta e custa mais uma tacada. Na areia, ela quase para.',
      'In the water, the ball goes back and costs an extra stroke. Sand nearly stops it.',
      'En el agua, la bola vuelve y cuesta un golpe más. En la arena casi se detiene.',
    ),
    say(
      [people(['!'])],
      'Os pinos rosa devolvem a bola com força. Forte demais, ela passa por cima do buraco!',
      'Pink bumpers fling the ball back. Too fast, and it skips over the hole!',
      'Los topes rosa devuelven la bola con fuerza. Si va muy rápido, ¡pasa por encima del hoyo!',
    ),
  ],
  truco: [
    say(
      [suits([3, 1], [2, 0], [14, 3], [13, 2], [11, 1])],
      'Da mais forte para a mais fraca: 3, 2, A, K, J, Q, 7, 6, 5, 4.',
      'From strongest to weakest: 3, 2, A, K, J, Q, 7, 6, 5, 4.',
      'De la más fuerte a la más débil: 3, 2, A, K, J, Q, 7, 6, 5, 4.',
    ),
    yes(
      [suits([6, 0]), '>', suits([7, 2])],
      'A vira manda: a carta seguinte é a manilha, a mais forte de todas. Virou 6? Manilha é o 7.',
      'The turned card rules: the next rank is the manilha, the strongest of all. A 6 turned? 7 is the manilha.',
      'La carta volteada manda: la siguiente es la manilha, la más fuerte. ¿Salió un 6? La manilha es el 7.',
    ),
    say(
      [suits([7, 2]), '>', suits([7, 1]), '>', suits([7, 0]), '>', suits([7, 3])],
      'Entre manilhas: paus, copas, espadas e ouros.',
      'Between manilhas: clubs, hearts, spades, diamonds.',
      'Entre manilhas: tréboles, corazones, picas y diamantes.',
    ),
    yes(
      [people(['1', '3', '6', '9', '12'], 1)],
      'Pediu truco: a mão passa de 1 para 3. A outra dupla aceita, corre ou pede 6!',
      'Call truco: the hand goes from 1 to 3. The rivals accept, run or call 6!',
      'Pides truco: la mano pasa de 1 a 3. La otra pareja acepta, huye o ¡pide 6!',
    ),
    say(
      [suits([4, 1], null, null), '=', '?'],
      'Blefe à vontade: ninguém sabe se a sua mão é boa.',
      'Bluff away: nobody knows if your hand is any good.',
      'Farolea: nadie sabe si tu mano es buena.',
    ),
    no(
      [people(['11', '7'], 0)],
      'Com 11 pontos, vocês veem as cartas um do outro e escolhem jogar valendo 3 ou correr. Sem truco!',
      'At 11 points you see each other’s cards and choose to play for 3 or run. No truco!',
      'Con 11 puntos ven las cartas de su pareja y eligen jugar por 3 o huir. ¡Sin truco!',
    ),
  ],
  donkey: [
    say(
      [suits([9, 0], [9, 1], [9, 2], [4, 3])],
      'Todos passam uma carta ao mesmo tempo para a pessoa seguinte. Junte quatro iguais.',
      'Everyone passes one card at the same time to the next person. Collect four of a kind.',
      'Todos pasan una carta al mismo tiempo a la siguiente persona. Junta cuatro iguales.',
    ),
    yes(
      [suits([9, 0], [9, 1], [9, 2], [9, 3]), '>', { hands: [1] }],
      'Fechou quatro iguais? Bata na mesa!',
      'Got four of a kind? Slam the table!',
      '¿Tienes cuatro iguales? ¡Golpea la mesa!',
    ),
    yes(
      [{ hands: [1, 1, 1] }],
      'Alguém bateu? Bata também, o mais rápido que puder, seja qual for a sua mão.',
      'Did someone slam? Slam too, as fast as you can, whatever your hand is.',
      '¿Alguien golpeó? Golpea también, lo más rápido que puedas, sea cual sea tu mano.',
    ),
    no(
      [suits([9, 0], [9, 1], [4, 2], [4, 3]), '>', { hands: [1] }],
      'Bateu à toa, sem quatro iguais e sem ninguém ter batido? Perde 20 pontos.',
      'Slammed for nothing? You lose 20 points.',
      '¿Golpeaste en falso? Pierdes 20 puntos.',
    ),
    no(
      [{ letters: 'BUR', marks: [2, 2, 2] }],
      'O último a bater não pontua e ganha uma letra.',
      'The last one to slam scores nothing and gets a letter.',
      'El último en golpear no puntúa y se lleva una letra.',
    ),
  ],
  bingo: [
    say(
      [{ bubbles: ['B7', 'N38', 'O70'] }],
      'As bolas saem no painel, uma a uma. Cada letra é uma coluna da cartela.',
      'Balls come out on the panel, one by one. Each letter is a column on your card.',
      'Las bolas salen en el panel, una a una. Cada letra es una columna del cartón.',
    ),
    yes(
      [BINGO_ART],
      'Saiu um número seu? Toque nele. Ninguém marca por você!',
      'Was your number drawn? Tap it. Nobody marks it for you!',
      '¿Salió un número tuyo? Tócalo. ¡Nadie lo marca por ti!',
    ),
    yes(
      [BINGO_ART, '>', { bubbles: ['Bingo!'] }],
      'Fechou uma linha, coluna ou diagonal? Grite bingo no botão. A estrela do meio já vale.',
      'Completed a row, column or diagonal? Shout bingo with the button. The middle star is free.',
      '¿Completaste una línea, columna o diagonal? Grita bingo con el botón. La estrella del medio ya vale.',
    ),
    say(
      [{ bubbles: ['+100', '+70', '+50'], best: 0 }],
      'Os três primeiros pontuam. Uma bola perdida ainda pode ser marcada depois.',
      'The first three score. A number you missed can still be marked later.',
      'Los tres primeros puntúan. Un número que se te pasó aún se puede marcar después.',
    ),
  ],
  hangman: [
    say(
      [{ letters: 'GATO', marks: [2, 2, null, 2] }],
      'Todos têm a mesma palavra e a mesma dica, cada um na sua forca.',
      'Everyone gets the same word and hint, each on their own gallows.',
      'Todos tienen la misma palabra y la misma pista, cada uno en su horca.',
    ),
    yes(
      [{ letters: 'A', marks: [2] }, '>', { letters: 'ÃA', marks: [2, 2] }],
      'Uma letra abre todas as casas dela, com acento ou não.',
      'One letter opens every spot it has, accents included.',
      'Una letra abre todas sus casillas, con o sin tilde.',
    ),
    no(
      [{ gallows: 6 }],
      'Seis erros e o boneco fica completo: acabou a rodada para você.',
      'Six misses complete the figure: the round is over for you.',
      'Seis errores completan el muñeco: se acabó la ronda para ti.',
    ),
    say(
      [{ bubbles: ['+120', '+90'], best: 0 }],
      'Acertar vale 60 pontos, mais 10 por erro que sobrou e um bônus para quem terminar antes.',
      'Solving is worth 60 points, plus 10 for each miss left and a bonus for finishing first.',
      'Acertar vale 60 puntos, más 10 por cada error que te quede y un bono por terminar antes.',
    ),
  ],
  mill: [
    say(
      [millArt('0..1....1..0....0....1..')],
      'Cada um põe nove peças, uma por vez, nos pontos do tabuleiro.',
      'Each player places nine pieces, one at a time, on the points of the board.',
      'Cada uno coloca nueve piezas, una por turno, en los puntos del tablero.',
    ),
    yes(
      [millArt('000....1.1....0.....1...', [0, 1, 2])],
      'Três suas na mesma linha formam uma trilha: tire uma peça do outro.',
      'Three of yours in a line make a mill: remove a rival piece.',
      'Tres tuyas en la misma línea forman un molino: quita una pieza del otro.',
    ),
    no(
      [millArt('111....0.0....1.....0...', [0, 1, 2])],
      'Peças em trilha estão protegidas, a menos que todas estejam.',
      'Pieces in a mill are protected, unless all of them are.',
      'Las piezas en molino están protegidas, salvo que todas lo estén.',
    ),
    say(
      [millArt('0.......1.......0.1.....')],
      'Depois, ande para um ponto vizinho. Com só três peças, você voa para qualquer lugar.',
      'Then slide to a neighboring point. With only three pieces left, you fly anywhere.',
      'Después, muévete a un punto vecino. Con solo tres piezas, vuelas a cualquier lugar.',
    ),
    yes(
      [people(['6', '2'], 0)],
      'Vence quem deixar o outro com duas peças ou sem ter como andar.',
      'Leave the rival with two pieces, or with no moves, to win.',
      'Gana quien deje al otro con dos piezas o sin poder moverse.',
    ),
  ],
  darts: [
    say(
      [{ darts: [[8, 20]] }],
      'A mira vai e volta. O primeiro toque trava o lado, e o segundo, a altura.',
      'The aim swings back and forth. The first tap locks the side, the second one the height.',
      'La mira va y viene. El primer toque fija el lado, y el segundo, la altura.',
    ),
    yes(
      [{ darts: [[0, -59]] }, '=', { text: '60' }],
      'O anel de dentro triplica o número do setor, e o da borda dobra.',
      'The inner ring triples the sector number, and the outer one doubles it.',
      'El anillo interior triplica el número del sector, y el del borde lo duplica.',
    ),
    yes(
      [{ darts: [[0, 0]] }, '=', { text: '50' }],
      'O centro vermelho vale 50, e o verde em volta, 25.',
      'The red center is worth 50, and the green around it, 25.',
      'El centro rojo vale 50, y el verde alrededor, 25.',
    ),
    no(
      [{ darts: [[80, 78]] }, '=', { text: '0' }],
      'Fora do alvo não vale nada. A cada dardo, a mira balança mais depressa.',
      'Off the board is worth nothing. The aim swings faster with every dart.',
      'Fuera del blanco no vale nada. Con cada dardo, la mira oscila más rápido.',
    ),
  ],
  bowling: [
    say(
      [{ pins: [] }],
      'A mira vai e volta. O primeiro toque trava o lado, e o segundo, a direção.',
      'The aim swings back and forth. The first tap locks the side, the second one the direction.',
      'La mira va y viene. El primer toque fija el lado, y el segundo, la dirección.',
    ),
    yes(
      [{ pins: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, '=', { text: '30' }],
      'Derrubou os dez de uma vez? É strike, e vale 30 pontos.',
      'All ten at once? That is a strike, worth 30 points.',
      '¿Los diez de una vez? Es strike, y vale 30 puntos.',
    ),
    yes(
      [{ pins: [0, 1, 2, 3, 4, 5, 7] }, '>', { pins: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, '=', { text: '17' }], // prettier-ignore
      'Sobrou pino? Jogue a segunda bola. O spare vale 10 mais os pinos da primeira.',
      'Pins left? Roll the second ball. A spare is worth 10 plus the pins of the first one.',
      '¿Quedaron bolos? Lanza la segunda bola. El spare vale 10 más los bolos de la primera.',
    ),
    say(
      [{ pins: [0, 1, 2, 4] }],
      'Mire um pouco ao lado do pino da frente: bem no meio, os do canto costumam ficar.',
      'Aim slightly beside the front pin: dead center often leaves the corner ones.',
      'Apunta un poco al lado del bolo de delante: justo al centro, los de la esquina suelen quedar.',
    ),
    no(
      [{ pins: [] }, '=', { text: '0' }],
      'Torto demais, a bola cai na canaleta.',
      'Too crooked, and the ball goes into the gutter.',
      'Demasiado torcida, la bola cae en la canaleta.',
    ),
  ],
  pegs: [
    say(
      [{ pegs: [10, 17, 22, 23, 24, 25, 26, 31, 38] }],
      'Toque em um pino e na casa vazia para onde ele vai pular.',
      'Tap a peg, then the empty hole it will jump to.',
      'Toca una ficha y luego la casilla vacía a la que va a saltar.',
    ),
    yes(
      [{ pegs: [23, 24] }, '>', { pegs: [25] }],
      'O pino pula por cima do vizinho, em linha reta, e o vizinho sai do tabuleiro.',
      'A peg jumps over its neighbor in a straight line, and the neighbor leaves the board.',
      'La ficha salta sobre su vecina, en línea recta, y la vecina sale del tablero.',
    ),
    say(
      [{ pegs: [10, 24, 26] }],
      'Travou? Desfaça quantas jogadas quiser ou toque em Terminei.',
      'Stuck? Undo as many moves as you like, or tap I’m done.',
      '¿Te trabaste? Deshaz las jugadas que quieras o toca Terminé.',
    ),
    yes(
      [{ pegs: [24] }, '=', { text: '100' }],
      'Quanto menos pinos sobrarem, mais pontos. Um só vale 100!',
      'The fewer pegs left, the more points. A single one is worth 100!',
      'Cuantas menos fichas queden, más puntos. ¡Una sola vale 100!',
    ),
  ],
  hearts: [
    yes(
      [suits([5, 2]), '>', suits([12, 2])],
      'A vaza abriu com paus? Quem tem paus joga paus, e a maior carta leva todas.',
      'The trick opened with clubs? If you have clubs, play clubs, and the highest takes them all.',
      '¿La baza abrió con tréboles? Quien tiene tréboles juega tréboles, y la más alta se las lleva.',
    ),
    say(
      [suits([5, 2]), '>', suits([12, 0])],
      'Não tem o naipe? Jogue o que quiser. É a hora de se livrar da dama de espadas!',
      'Out of that suit? Play anything. It is time to dump the queen of spades!',
      '¿No tienes el palo? Juega lo que quieras. ¡Es hora de soltar la reina de picas!',
    ),
    no(
      [suits([4, 1])],
      'Não dá para abrir com copas antes de alguém jogar a primeira, a não ser que só reste copas.',
      'You cannot open with a heart before someone plays the first one, unless hearts are all you have.',
      'No puedes abrir con corazones antes de que salga el primero, salvo que solo te queden corazones.',
    ),
    yes(
      [people(['0', '3', '8'], 0)],
      'Cada copas pesa 1, e a dama de espadas pesa 5. Quanto menos você levar, melhor.',
      'Each heart weighs 1, and the queen of spades weighs 5. The less you take, the better.',
      'Cada corazón pesa 1, y la reina de picas pesa 5. Cuanto menos te lleves, mejor.',
    ),
    yes(
      [suits([14, 1], [13, 1], [12, 0]), '>', people(['+100'], 0)],
      'Levou todas as cartas que pesam? A rodada vira: 100 para você e zero para o resto.',
      'Took every card that weighs? The round flips: 100 for you and zero for everyone else.',
      '¿Te llevaste todas las cartas que pesan? La ronda se da vuelta: 100 para ti y cero para el resto.',
    ),
  ],
  bids: [
    say(
      [people(['2 / 2', '1 / 2'], 0)],
      'Disse 2 e levou 2? Vale 120. Disse 2 e levou 1? Vale só 30.',
      'Said 2 and took 2? That is 120. Said 2 and took 1? Only 30.',
      '¿Dijiste 2 y te llevaste 2? Vale 120. ¿Dijiste 2 y te llevaste 1? Solo 30.',
    ),
    yes(
      [suits([14, 2]), '<', suits([2, 1])],
      'Se o trunfo é copas, até o dois de copas passa o ás de paus.',
      'If hearts are trumps, even the two of hearts beats the ace of clubs.',
      'Si el triunfo es corazones, hasta el dos de corazones gana al as de tréboles.',
    ),
    say(
      [people(['0'], 0)],
      'Dizer zero também vale: fuja de todas as vazas e ganhe 100.',
      'Saying zero counts too: dodge every trick and earn 100.',
      'Decir cero también vale: huye de todas las bazas y gana 100.',
    ),
    say(
      [hand(9, 4), '>', hand(9, 4, 13)],
      'A cada rodada, uma carta a mais na mão e um palpite mais difícil.',
      'Each round brings one more card and a harder call.',
      'En cada ronda hay una carta más y un pronóstico más difícil.',
    ),
  ],
  sevenhalf: [
    yes(
      [suits([7, 1], [13, 0]), '>', { text: '7½' }],
      'Um sete e uma figura: sete e meio cravado, 150 pontos!',
      'A seven and a face card: exactly seven and a half, 150 points!',
      'Un siete y una figura: siete y medio exacto, ¡150 puntos!',
    ),
    no(
      [suits([5, 2], [4, 3]), '>', { text: '9' }],
      'Passou de 7½, a mão estoura e não vale nada.',
      'Over 7½ the hand busts and is worth nothing.',
      'Si pasas de 7½, la mano se pierde y no vale nada.',
    ),
    say(
      [suits(null, [2, 1]), people(['?'])],
      'Os outros veem as cartas que você pediu, mas nunca a primeira. Dá para blefar!',
      'Others see the cards you drew, but never your first one. Bluff away!',
      'Los demás ven las cartas que pediste, pero nunca la primera. ¡Puedes farolear!',
    ),
    say(
      [people(['+100', '+40', '0'], 0)],
      'Parou sem estourar, mas longe? Ainda leva 40.',
      'Stood without busting, but far away? You still get 40.',
      '¿Te plantaste sin pasarte, pero lejos? Aún ganas 40.',
    ),
  ],
  trumps: [
    yes(
      [{ animals: [37], stat: 1 }, '>', people(['320', '110'], 0)],
      'Velocidade? O falcão mergulha a 320 km/h e passa qualquer um.',
      'Speed? The falcon dives at 320 km/h and beats anyone.',
      '¿Velocidad? El halcón baja a 320 km/h y le gana a cualquiera.',
    ),
    no(
      [{ animals: [37], stat: 0 }],
      'Mas em peso ele perde de quase todos. Guarde cada carta para a hora certa.',
      'But by weight it loses to almost everyone. Save each card for the right moment.',
      'Pero en peso pierde contra casi todos. Guarda cada carta para el momento justo.',
    ),
    say(
      [{ animals: [30], stat: 2 }],
      'A tartaruga gigante quase não anda, mas vive 120 anos!',
      'The giant tortoise barely moves, but it lives for 120 years!',
      'La tortuga gigante casi no camina, ¡pero vive 120 años!',
    ),
    say(
      [people(['=', '='], 0)],
      'Empate no maior número? A mesa conta para os dois.',
      'A tie for the biggest number? The table counts for both.',
      '¿Empate en el número más grande? La mesa cuenta para los dos.',
    ),
  ],
  escopa: [
    yes(
      [suits([7, 3]), '+', suits([11, 0]), '>', { text: '15' }],
      'Sete mais valete, que vale 8, dá 15: leve as duas.',
      'Seven plus a jack, worth 8, makes 15: take them both.',
      'Siete más una jota, que vale 8, da 15: llévate las dos.',
    ),
    yes(
      [suits([13, 2]), '+', suits([14, 0], [4, 1]), '>', { text: '15' }],
      'Dá para levar várias de uma vez: rei, ás e quatro.',
      'You can take several at once: king, ace and four.',
      'Puedes llevarte varias a la vez: rey, as y cuatro.',
    ),
    say(
      [suits([7, 3])],
      'O sete de ouros vale 1 ponto sozinho. Não deixe escapar!',
      'The seven of diamonds is worth 1 point on its own. Do not let it go!',
      'El siete de diamantes vale 1 punto por sí solo. ¡Que no se escape!',
    ),
    say(
      [people(['+1', '+1', '+1'])],
      'No fim, mais um ponto para quem tem mais cartas, mais ouros e mais setes.',
      'At the end, one more point each for the most cards, most diamonds and most sevens.',
      'Al final, un punto más para quien tiene más cartas, más diamantes y más sietes.',
    ),
  ],
  cheat: [
    say(
      [people(['A', '2', '3'])],
      'O valor pedido muda a cada vez: ás, dois, três… até o rei, e começa de novo.',
      'The rank asked for changes every turn: ace, two, three… up to the king, and over again.',
      'El valor pedido cambia en cada turno: as, dos, tres… hasta el rey, y vuelta a empezar.',
    ),
    yes(
      [suits(null, null), '>', { text: '2 × 7' }],
      'Jogue até quatro cartas viradas e diga que são desse valor. Podem ser, ou não.',
      'Play up to four cards face down and say they are that rank. They may be, or not.',
      'Juega hasta cuatro cartas boca abajo y di que son de ese valor. Pueden serlo, o no.',
    ),
    no(
      [suits([7, 0], [4, 1])],
      'Alguém duvidou e uma das cartas era outra? Você leva o monte inteiro.',
      'Someone doubted and one of the cards was different? You take the whole pile.',
      '¿Alguien desconfió y una de las cartas era otra? Te llevas todo el montón.',
    ),
    no(
      [suits([7, 0], [7, 1])],
      'Duvidou e era verdade? Quem leva o monte é você.',
      'You doubted and it was true? You take the pile.',
      '¿Desconfiaste y era verdad? El montón te lo llevas tú.',
    ),
    yes(
      [people(['0', '4', '9'], 0)],
      'Ficou sem cartas e ninguém pegou a mentira? Você venceu.',
      'Out of cards and nobody caught the lie? You win.',
      '¿Te quedaste sin cartas y nadie descubrió la mentira? Ganaste.',
    ),
  ],
  oldmaid: [
    say(
      [suits(null, null, null)],
      'Na sua vez, toque em uma das cartas viradas da pessoa seguinte.',
      'On your turn, tap one of the hidden cards of the next person.',
      'En tu turno, toca una de las cartas ocultas de la persona siguiente.',
    ),
    yes(
      [suits([9, 0], [9, 1])],
      'Formou um par? As duas cartas saem da sua mão sozinhas.',
      'Got a pair? Both cards leave your hand on their own.',
      '¿Formaste una pareja? Las dos cartas salen solas de tu mano.',
    ),
    say(
      [{ suits: [OLD_MAID] }],
      'Só uma carta não tem par: o mico. Se ele chegar, faça cara de paisagem.',
      'Only one card has no pair: the monkey. If it comes to you, keep a straight face.',
      'Solo una carta no tiene pareja: la mona. Si te llega, pon cara de nada.',
    ),
    yes(
      [people(['1º', '2º', '3º'], 0)],
      'Quem fica sem cartas escapa. Quanto antes, mais pontos.',
      'Run out of cards and you are safe. The sooner, the more points.',
      'Quien se queda sin cartas se salva. Cuanto antes, más puntos.',
    ),
  ],
  rummy: [
    say(
      [suits(null, [8, 3])],
      'Compre uma carta do monte ou pegue a última que alguém descartou. Depois, descarte uma.',
      'Draw a card from the stock or take the last one someone discarded. Then discard one.',
      'Roba una carta del mazo o toma la última que alguien descartó. Después, descarta una.',
    ),
    yes(
      [suits([7, 0], [7, 1], [7, 2])],
      'Trinca: três ou quatro cartas do mesmo valor, cada uma de um naipe.',
      'Set: three or four cards of the same rank, each of a different suit.',
      'Trío: tres o cuatro cartas del mismo valor, cada una de un palo.',
    ),
    yes(
      [suits([4, 3], [5, 3], [6, 3])],
      'Sequência: três ou mais seguidas do mesmo naipe. O ás vale antes do 2 e depois do rei.',
      'Run: three or more in a row of the same suit. The ace goes before the 2 and after the king.',
      'Escalera: tres o más seguidas del mismo palo. El as va antes del 2 y después del rey.',
    ),
    no(
      [suits([13, 1], [14, 1], [2, 1])],
      'A sequência não dá a volta: rei, ás e dois não formam jogo.',
      'Runs do not wrap around: king, ace and two do not match.',
      'La escalera no da la vuelta: rey, as y dos no forman juego.',
    ),
    yes(
      [people(['9', '6', '3'], 0)],
      'O aparelho separa os jogos prontos. Com as nove cartas em jogos, a rodada acaba na hora.',
      'Your device sorts what already matches. With all nine cards matched, the round ends at once.',
      'Tu dispositivo separa los juegos listos. Con las nueve cartas en juegos, la ronda termina al instante.',
    ),
  ],
  briscola: [
    say(
      [suits([14, 3], [4, 0], [12, 1])],
      'Um contra um, com três cartas na mão. Cada um joga uma, e quem vence leva as duas.',
      'One on one, with three cards in hand. Each plays one, and the winner takes both.',
      'Uno contra uno, con tres cartas en la mano. Cada uno juega una, y quien gana se lleva las dos.',
    ),
    say(
      [suits([14, 0], [7, 0], [13, 0], [11, 0], [12, 0])],
      'Ás vale 11 e sete vale 10. Depois vêm rei, valete e dama: 4, 3 e 2. O resto não vale nada.',
      'Aces are worth 11 and sevens 10. Then king, jack and queen: 4, 3 and 2. The rest is worth nothing.',
      'El as vale 11 y el siete, 10. Después, rey, jota y reina: 4, 3 y 2. El resto no vale nada.',
    ),
    yes(
      [suits([14, 0], [2, 3])],
      'O naipe virado é o trunfo. Até o dois de trunfo vence um ás de outro naipe!',
      'The turned-up suit is the trump. Even a two of trumps beats an ace of another suit!',
      'El palo descubierto es el triunfo. ¡Hasta el dos de triunfo le gana a un as de otro palo!',
    ),
    no(
      [suits([5, 1], [14, 2])],
      'Naipe diferente e sem trunfo? Perde para a primeira carta, por mais alta que seja.',
      'Different suit and no trump? It loses to the first card, however high it is.',
      '¿Otro palo y sin triunfo? Pierde contra la primera carta, por alta que sea.',
    ),
    yes(
      [people(['74', '46'], 0)],
      'São 120 pontos no baralho. Quem passar de 60 vence.',
      'There are 120 points in the deck. Go over 60 to win.',
      'Hay 120 puntos en la baraja. Gana quien pase de 60.',
    ),
  ],
  ludo: [
    say(
      [dice([6]), '>', grid('0...')],
      'Cada pessoa tem duas peças: uma já na rua e outra na base. Só o 6 tira a peça da base.',
      'Everyone has two pieces: one on the road and one at base. Only a 6 brings it out.',
      'Cada persona tiene dos piezas: una en la calle y otra en la base. Solo el 6 la saca.',
    ),
    yes(
      [grid('0..1'), dice([3]), '>', grid('...0')],
      'Caiu na casa de um rival? A peça dele volta para a base, e você joga de novo.',
      'Landed on a rival? Their piece goes back to base, and you roll again.',
      '¿Caíste sobre un rival? Su pieza vuelve a la base, y tiras otra vez.',
    ),
    no(
      [grid('1..*'), dice([3]), '=', '?'],
      'Nas casas com estrela ninguém é capturado: dá para dividir.',
      'Nobody gets captured on star spaces: you share them.',
      'En las casillas con estrella nadie es capturado: se comparten.',
    ),
    say(
      [dice([6]), '=', dice([0])],
      'Tirou 6? Joga de novo. Até três jogadas seguidas.',
      'Rolled a 6? Roll again. Up to three in a row.',
      '¿Sacaste 6? Tiras otra vez. Hasta tres seguidas.',
    ),
    yes(
      [people(['1º', '2º'], 0)],
      'Dê a volta, entre no caminho da sua cor e chegue ao centro. Quem levar as duas peças vence.',
      'Go around, enter the lane of your color and reach the center. First to bring both pieces wins.',
      'Da la vuelta, entra en el camino de tu color y llega al centro. Gana quien lleve las dos piezas.',
    ),
  ],
  mancala: [
    say(
      [mancalaArt([4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0], 6)],
      'Toque em uma casa sua: as sementes caem uma a uma, para a direita. O seu depósito é o da direita.',
      'Tap one of your pits: the seeds drop one by one to the right. Your store is on the right.',
      'Toca una casilla tuya: las semillas caen una a una hacia la derecha. Tu depósito es el de la derecha.',
    ),
    yes(
      [mancalaArt([4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0], 6)],
      'A última semente caiu no seu depósito? Jogue de novo!',
      'Did the last seed land in your store? Play again!',
      '¿La última semilla cayó en tu depósito? ¡Juega otra vez!',
    ),
    yes(
      [mancalaArt([0, 1, 0, 3, 2, 0, 9, 2, 1, 4, 0, 5, 1, 8], 1)],
      'A última caiu em uma casa sua que estava vazia? Você leva ela e as sementes da casa em frente.',
      'Did it land in an empty pit of yours? You take it plus the seeds across from it.',
      '¿Cayó en una casilla tuya que estaba vacía? Te llevas esa y las semillas de enfrente.',
    ),
    say(
      [people(['26', '22'], 0)],
      'Quando um lado esvazia, cada um guarda o que sobrou no seu. Quem tem mais sementes vence.',
      'When one side is empty, each player keeps what is left on theirs. Most seeds wins.',
      'Cuando un lado se vacía, cada uno guarda lo que quedó en el suyo. Gana quien tenga más semillas.',
    ),
  ],
  penalty: [
    yes(
      [{ goal: { kick: 3, dive: 2, result: 'goal' } }],
      'Chute baixo: entra se o goleiro pular para outro lado.',
      'Low shot: it goes in if the keeper dives the other way.',
      'Tiro bajo: entra si el portero se lanza a otro lado.',
    ),
    no(
      [{ goal: { kick: 5, dive: 2, result: 'saved' } }],
      'O goleiro acertou o lado de um chute baixo? Defendeu.',
      'Did the keeper guess the side of a low shot? Saved.',
      '¿El portero acertó el lado de un tiro bajo? Parada.',
    ),
    no(
      [{ goal: { kick: 0, dive: 1, result: 'missed' } }],
      'Chute alto: o goleiro não alcança, mas um em cada três vai por cima do gol.',
      'High shot: the keeper cannot reach it, but one in three flies over the bar.',
      'Tiro alto: el portero no llega, pero uno de cada tres se va por encima.',
    ),
    say(
      [people(['+50', '+50'])],
      'Na mesma rodada, você chuta contra uma pessoa e defende o chute de outra. Gol e defesa valem 50.',
      'In the same round, you shoot against one person and keep goal against another. Goals and saves are worth 50.',
      'En la misma ronda, disparas contra una persona y paras el tiro de otra. Gol y parada valen 50.',
    ),
  ],
  president: [
    say(
      [suits([3, 0], [4, 1], [10, 2], [13, 3], [14, 0], [2, 1])],
      'O 3 é a carta mais fraca, e o 2 é a mais forte, acima do ás.',
      'The 3 is the weakest card, and the 2 is the strongest, above the ace.',
      'El 3 es la carta más débil, y el 2 la más fuerte, por encima del as.',
    ),
    yes(
      [suits([7, 0], [7, 1]), '>', suits([9, 2], [9, 3])],
      'Mesa com duas cartas iguais? Só duas iguais mais fortes vencem.',
      'Two of a kind on the table? Only two stronger ones beat them.',
      '¿Dos cartas iguales en la mesa? Solo dos iguales más fuertes ganan.',
    ),
    no(
      [suits([7, 0], [7, 1]), '>', suits([13, 2])],
      'Uma carta só não vence um par, mesmo sendo mais forte.',
      'A single card never beats a pair, even a stronger one.',
      'Una sola carta no gana a una pareja, aunque sea más fuerte.',
    ),
    say(
      [suits([2, 1]), '>', '…', '>', suits([3, 0], [3, 2], [3, 1])],
      'Passou? Só volta quando a mesa limpar. Se todos passam, quem jogou por último abre com o que quiser.',
      'Passed? You are back when the table clears. If all pass, the last to play opens with anything.',
      '¿Pasaste? Vuelves cuando se limpie la mesa. Si todos pasan, el último en jugar abre con lo que quiera.',
    ),
    say(
      [people(['1º', '3º']), '<', suits([2, 0], [14, 3])],
      'Na rodada seguinte, o último entrega as duas melhores cartas ao presidente e recebe as piores dele.',
      'Next round, last place hands the president its two best cards and gets the worst ones back.',
      'En la ronda siguiente, el último entrega sus dos mejores cartas al presidente y recibe las peores.',
    ),
  ],
  yacht: [
    say(
      [dice([5, 2, 5, 1, 5], [0, 2, 4]), '>', dice([5, 6, 5, 5, 5])],
      'Guarde os dados bons e jogue os outros de novo, até duas vezes.',
      'Keep the good dice and roll the others again, up to twice.',
      'Guarda los dados buenos y tira los otros otra vez, hasta dos veces.',
    ),
    say(
      [dice([4, 4, 4, 1, 6], [0, 1, 2]), '=', '12'],
      'Nas linhas de 1 a 6, some só os dados daquele número.',
      'On lines 1 to 6, add up only the dice with that number.',
      'En las líneas del 1 al 6, suma solo los dados de ese número.',
    ),
    yes(
      [dice([1, 2, 3, 4, 5]), '=', '20'],
      'Sequência vale 20: de 1 a 5 ou de 2 a 6.',
      'A straight is worth 20: 1 to 5 or 2 to 6.',
      'Escalera vale 20: del 1 al 5 o del 2 al 6.',
    ),
    yes(
      [dice([3, 3, 3, 6, 6]), '=', '30'],
      'Full, três iguais mais um par, vale 30. Quadra vale 40, e cinco iguais valem 50!',
      'Full house, three plus a pair, is worth 30. Four of a kind, 40, and five of a kind, 50!',
      'Full, tres iguales más una pareja, vale 30. Póker vale 40, ¡y cinco iguales, 50!',
    ),
    no(
      [dice([1, 2, 4, 6, 6]), '=', '0'],
      'Cada linha só pode ser usada uma vez. Deu tudo errado? Sacrifique a que faz menos falta.',
      'Each line can be used only once. Bad luck? Sacrifice the one you will miss least.',
      'Cada línea se usa una sola vez. ¿Mala suerte? Sacrifica la que menos te haga falta.',
    ),
  ],
  liar: [
    say(
      [dice([1, 4, 4, 6, 2]), '+', dice([0, 0, 0, 0, 0])],
      'Você vê só os seus dados. A aposta vale para os dados da mesa inteira.',
      'You only see your own dice. Bids count the dice of the whole table.',
      'Solo ves tus dados. La apuesta cuenta los dados de toda la mesa.',
    ),
    yes(
      ['3 ×', dice([4]), '>', '3 ×', dice([6]), '>', '4 ×', dice([2])],
      'Cada aposta sobe a quantidade ou, com a mesma quantidade, o número.',
      'Each bid raises the amount or, with the same amount, the number.',
      'Cada apuesta sube la cantidad o, con la misma cantidad, el número.',
    ),
    say(
      ['3 ×', dice([4]), '=', dice([1, 4, 4], [0, 1, 2])],
      'O 1 é curinga: conta como qualquer número.',
      'Ones are wild: they count as any number.',
      'El 1 es comodín: cuenta como cualquier número.',
    ),
    yes(
      ['6 ×', dice([5]), '>', dice([5, 5, 1], [0, 1, 2]), '=', '3'],
      'Duvidou e havia menos? Você leva 100. Quem mentiu fica sem nada e perde um dado.',
      'Doubted and there were fewer? You take 100. The liar gets nothing and loses a die.',
      '¿Dudaste y había menos? Te llevas 100. Quien mintió no gana nada y pierde un dado.',
    ),
    no(
      ['2 ×', dice([3]), '>', dice([3, 3, 1], [0, 1, 2]), '=', '3'],
      'Havia a quantidade ou mais? A aposta era verdade, e quem duvidou é que perde.',
      'There were that many or more? The bid was true, and the doubter loses.',
      '¿Había esa cantidad o más? La apuesta era verdad, y pierde quien dudó.',
    ),
  ],
  sticks: [
    say(
      [{ sticks: [0, 1, 2, 3] }],
      'Esconda de zero a três palitos na mão. Ninguém vê.',
      'Hide zero to three matchsticks in your hand. Nobody sees.',
      'Esconde de cero a tres palillos en la mano. Nadie los ve.',
    ),
    say(
      [people(['5', '7', '4'])],
      'Um por vez, digam quantos palitos há em todas as mãos. Não vale repetir o número de outro.',
      'One at a time, say how many sticks all hands hold. No repeating a number.',
      'Por turnos, digan cuántos palillos hay en todas las manos. No vale repetir un número.',
    ),
    yes(
      [{ sticks: [2, 0, 3] }, '=', '5', '>', people(['5'], 0)],
      'Acertou em cheio? 100 pontos. Se ninguém acertar, quem chegar mais perto leva 50.',
      'Spot on? 100 points. If nobody is, the closest takes 50.',
      '¿Exacto? 100 puntos. Si nadie acierta, quien quede más cerca se lleva 50.',
    ),
    say(
      [people(['9', '?']), '>', { sticks: [3, null] }],
      'Escute os palpites: um número alto pode ser de quem está com a mão cheia. Ou blefando!',
      'Listen to the guesses: a high one may come from a full hand. Or from a bluffer!',
      'Escucha los números: uno alto puede ser de una mano llena. ¡O de un farol!',
    ),
  ],
  poker: [
    say(
      [suits([14, 0], [14, 1]), '+', suits([9, 2], [9, 3], [4, 0])],
      'Você tem 2 cartas secretas e a mesa abre 5. Vale a melhor mão de 5 cartas.',
      'You hold 2 secret cards and the table opens 5. The best 5-card hand counts.',
      'Tienes 2 cartas secretas y la mesa abre 5. Vale la mejor mano de 5 cartas.',
    ),
    yes(
      [suits([9, 0], [9, 1]), '>', suits([9, 0], [9, 1], [9, 2])],
      'Par, dois pares, trinca, sequência, cinco do mesmo naipe, trinca com par, quadra e sequência de naipe.',
      'Pair, two pair, three of a kind, straight, flush, full house, four of a kind, straight flush.',
      'Par, doble par, trío, escalera, color, full, póker y escalera de color.',
    ),
    say(
      [people(['100', '100', '…'], 1)],
      'Pague para seguir, aumente para pressionar ou desista e guarde as fichas.',
      'Call to stay in, raise to add pressure, or fold and keep your chips.',
      'Iguala para seguir, sube para presionar o retírate y guarda tus fichas.',
    ),
    yes(
      [suits([7, 0], [2, 1]), '>', '+300'],
      'Todos desistiram? O pote é seu, mesmo sem nada na mão.',
      'Everyone folded? The pot is yours, even with nothing.',
      '¿Todos se retiraron? El bote es tuyo, aunque no tengas nada.',
    ),
    say(
      [people(['1000', '+500', '−500'])],
      'As fichas são de mentira. Quem zera recebe 500, que descontam no fim. Cada 10 fichas valem 1 ponto.',
      'Chips are pretend. Go broke and you get 500, taken off at the end. Every 10 chips are worth 1 point.',
      'Las fichas son de mentira. Quien se queda sin nada recibe 500, que se descuentan al final. Cada 10 fichas valen 1 punto.',
    ),
  ],
  blackjack: [
    yes(
      [hand(14, 13), '=', '21'],
      'Ás com figura: 21 logo de cara! Vale 150 pontos.',
      'Ace and a face card: 21 right away! Worth 150 points.',
      'As con figura: ¡21 de entrada! Vale 150 puntos.',
    ),
    yes(
      [hand(9, 5, 6), '=', '20'],
      'Bem perto de 21: ótima hora de parar.',
      'Very close to 21: a great time to stop.',
      'Muy cerca de 21: buen momento para parar.',
    ),
    no(
      [hand(10, 6, 8), '=', '24'],
      'Passou de 21: estourou e não ganha nada.',
      'Over 21: you bust and win nothing.',
      'Más de 21: te pasaste y no ganas nada.',
    ),
    say(
      [hand(14, 5, 9), '=', '15'],
      'O ás vale 11, mas vira 1 se for para você não estourar.',
      'An ace is 11, but turns into 1 to keep you from busting.',
      'El as vale 11, pero pasa a 1 para que no te pases.',
    ),
    yes(
      [people(['20', '18'], 0)],
      'Você tem 20 e a banca, 18: vitória, 100 pontos.',
      'You have 20 and the dealer 18: you win 100 points.',
      'Tienes 20 y la banca 18: ganas 100 puntos.',
    ),
    say(
      [people(['18', '18'])],
      'Igual à banca: empate, 50 pontos.',
      'Same as the dealer: a tie, 50 points.',
      'Igual que la banca: empate, 50 puntos.',
    ),
  ],
  word: [
    say(
      [{ letters: 'P', marks: [2] }],
      'Verde: a letra está certa e no lugar certo.',
      'Green: right letter, right spot.',
      'Verde: letra correcta en el lugar correcto.',
    ),
    say(
      [{ letters: 'A', marks: [1] }],
      'Amarelo: a palavra tem esta letra, mas em outro lugar.',
      'Yellow: the word has this letter, but somewhere else.',
      'Amarillo: la palabra tiene esta letra, en otro lugar.',
    ),
    say(
      [{ letters: 'U', marks: [0] }],
      'Cinza: a palavra não tem esta letra. Troque por outra.',
      'Gray: this letter is not in the word. Try another.',
      'Gris: la palabra no tiene esta letra. Prueba otra.',
    ),
    yes(
      [{ letters: 'PIANO', marks: [2, 2, 2, 2, 2] }],
      'Tudo verde: você descobriu a palavra!',
      'All green: you found the word!',
      'Todo verde: ¡descubriste la palabra!',
    ),
    no(
      [{ letters: 'XQZKW', marks: [null, null, null, null, null] }],
      'Só valem palavras que existem. Esta não gasta tentativa.',
      'Only real words count. This one does not use up a try.',
      'Solo valen palabras reales. Esta no gasta un intento.',
    ),
    say(
      [people(['150', '130', '110'], 0)],
      'De primeira vale 150. Cada tentativa a mais tira 20.',
      'First try is worth 150. Each extra try costs 20.',
      'A la primera vale 150. Cada intento de más quita 20.',
    ),
  ],
  reflex: [
    no(
      [{ screen: 'wait' }, '!'],
      'Tocou antes de a cor mudar: queimou a largada.',
      'Tapped before the color changed: false start.',
      'Tocaste antes del cambio de color: salida en falso.',
    ),
    yes(
      [{ screen: 'wait' }, '>', { screen: 'go' }],
      'Mudou para verde-limão: toque já!',
      'It turned lime green: tap now!',
      'Cambió a verde lima: ¡toca ya!',
    ),
    say(
      [people(['310 ms', '190 ms'], 1)],
      'Menos tempo, mais pontos. O mais rápido ganha 25 extras.',
      'Less time, more points. The fastest gets 25 extra.',
      'Menos tiempo, más puntos. El más rápido gana 25 extra.',
    ),
  ],
  sequence: [
    yes(
      [{ inks: [0, 3, 1] }, '>', { inks: [0, 3, 1] }],
      'Repetiu na mesma ordem: continua no jogo.',
      'Same order: you stay in the game.',
      'Mismo orden: sigues en juego.',
    ),
    no(
      [{ inks: [0, 3, 1] }, '>', { inks: [0, 1, 3] }],
      'Trocou duas cores: está fora.',
      'Two colors swapped: you are out.',
      'Cambiaste dos colores: quedas fuera.',
    ),
    say(
      [{ inks: [0, 3, 1] }, '>', { inks: [0, 3, 1, 2] }],
      'A cada rodada, há uma cor a mais para decorar.',
      'Each round there is one more color to remember.',
      'En cada ronda hay un color más para memorizar.',
    ),
  ],
  math: [
    yes(
      ['7 × 8', '=', SUM],
      'As outras respostas são parecidas: confira antes de tocar.',
      'The other answers look alike: check before you tap.',
      'Las otras respuestas se parecen: revisa antes de tocar.',
    ),
    FASTER,
    GUESS_AWAY,
  ],
  colors: [
    yes(
      [{ word: 1, ink: 0 }, '>', { inks: [0] }],
      'O que vale é a tinta: ela é vermelha.',
      'The ink is what counts: it is red.',
      'Lo que vale es la tinta: es roja.',
    ),
    no(
      [{ word: 1, ink: 0 }, '>', { inks: [1] }],
      'Quem lê a palavra cai na pegadinha.',
      'If you read the word, you fall for the trick.',
      'Quien lee la palabra cae en la trampa.',
    ),
    FASTER,
  ],
  impostor: [
    say(
      [people(['PIZZA', '?', 'PIZZA'])],
      'Só o impostor não sabe a palavra. Ele precisa fingir.',
      'Only the impostor does not know the word and must fake it.',
      'Solo el impostor no sabe la palabra. Tiene que fingir.',
    ),
    no(
      [people(['PIZZA!']), '>', people(['', '!'], 1)],
      'Dica óbvia demais: o impostor diz a palavra e vence.',
      'Too obvious a hint: the impostor says the word and wins.',
      'Pista demasiado obvia: el impostor dice la palabra y gana.',
    ),
    yes(
      [people(['+150', '0', '+150'], 0)],
      'Acharam: 100 para o grupo e 50 para quem votou nele.',
      'Caught: 100 for the group, plus 50 if you voted for them.',
      'Lo atraparon: 100 para el grupo y 50 a quien lo votó.',
    ),
    no(
      [people(['0', '+200', '0'], 1)],
      'Votaram na pessoa errada: o impostor escapa com 200.',
      'You voted for the wrong person: the impostor gets 200.',
      'Votaron a otra persona: el impostor escapa con 200.',
    ),
    say(
      [people(['', '?']), '>', { options: ['PIZZA', '...', '...', '...'], right: 0 }],
      'Descoberto, o impostor ainda tenta adivinhar a palavra.',
      'Once caught, the impostor can still guess the word.',
      'Descubierto, el impostor aún puede adivinar la palabra.',
    ),
    say(
      [people(['...', '...', '...'])],
      'Boa dica: mostra que você sabe, sem entregar a palavra.',
      'Good hint: shows you know it without giving it away.',
      'Buena pista: muestra que sabes, sin revelar la palabra.',
    ),
  ],
  likely: [
    say(
      [{ faces: ['fox', 'fox', 'frog'] }, '>', people(['2'], 0)],
      'Dois votos na raposa e um no sapo: deu raposa.',
      'Two votes for the fox and one for the frog: it is the fox.',
      'Dos votos al zorro y uno a la rana: ganó el zorro.',
    ),
    yes(
      [people(['+100', '+100', '0'], 0)],
      'Quem votou com a maioria ganha 100 pontos.',
      'Everyone who voted with the majority gets 100 points.',
      'Quien votó con la mayoría gana 100 puntos.',
    ),
    say(
      [people(['?']), '>', { faces: ['fox'] }],
      'Combina com você? Pode votar em si!',
      'Does it sound like you? You can vote for yourself!',
      '¿Va contigo? ¡Puedes votarte!',
    ),
  ],
  truth: [
    say(
      [people(['+50', '0'], 0)],
      'Pouca certeza: acertar dá 50, e errar não tira nada.',
      'Not sure: 50 if you are right, nothing lost if wrong.',
      'Poca certeza: acertar da 50, y fallar no quita nada.',
    ),
    say(
      [people(['+100', '−50'], 0)],
      'Certeza média: acertar dá 100, e errar tira 50.',
      'Fairly sure: 100 if you are right, minus 50 if wrong.',
      'Certeza media: acertar da 100, y fallar quita 50.',
    ),
    say(
      [people(['+200', '−200'], 0)],
      'Certeza total: acertar dá 200, mas errar tira 200!',
      'Totally sure: 200 if you are right, minus 200 if wrong!',
      'Certeza total: acertar da 200, ¡pero fallar quita 200!',
    ),
  ],
  odd: [
    yes(
      [{ symbols: [0, 0, 2, 0] }, '>', { symbols: [2] }],
      'Ache o que três têm em comum. A que sobra é a resposta.',
      'Find what three have in common. The leftover is the answer.',
      'Busca lo que tres tienen en común. La que sobra es la respuesta.',
    ),
    FASTER,
    GUESS_AWAY,
  ],
  rather: [
    yes(
      [people(['A', 'B', 'A'], 0), '>', 'A'],
      'A maioria foi no A: quem escolheu A ganha 100.',
      'Most people chose A: everyone on A gets 100.',
      'La mayoría eligió A: quienes eligieron A ganan 100.',
    ),
    say(
      [people(['A', 'B']), '>', '+100'],
      'Metade para cada lado: empate, e todos ganham.',
      'Half and half: a tie, and everyone scores.',
      'Mitad y mitad: empate, y todos ganan.',
    ),
    say(
      [people(['A?', 'B?', 'B?'])],
      'Pense no que o grupo vai escolher, e não só no seu gosto.',
      'Think about what the group will pick, not just your taste.',
      'Piensa en lo que elegirá el grupo, no solo en tu gusto.',
    ),
  ],
  bluff: [
    yes(
      [{ options: ['A', 'B', 'C', 'D'], right: 1 }, '+100'],
      'Achou a verdade no meio das mentiras: 100 pontos.',
      'You found the truth among the lies: 100 points.',
      'Encontraste la verdad entre las mentiras: 100 puntos.',
    ),
    yes(
      [people(['+50', '?'], 0)],
      'Alguém acreditou na sua mentira: 50 por pessoa enganada.',
      'Someone believed your lie: 50 per person fooled.',
      'Alguien creyó tu mentira: 50 por persona engañada.',
    ),
    no(
      [people(['!']), '>', '?'],
      'Escreveu a verdade sem querer? O jogo pede outra mentira.',
      'Wrote the truth by accident? You must write another lie.',
      '¿Escribiste la verdad sin querer? El juego pide otra mentira.',
    ),
  ],
  memory: [
    yes(
      [{ faces: ['lion', 'lion'] }, '>', '+50'],
      'Formou um par: 50 pontos, e você joga de novo.',
      'A pair: 50 points, and you go again.',
      'Un par: 50 puntos, y juegas otra vez.',
    ),
    no(
      [{ faces: ['lion', 'panda'] }, '>', { faces: [null, null] }],
      'Diferentes: as duas desviram, e a vez passa.',
      'Different: both flip back, and the turn passes.',
      'Diferentes: las dos se voltean y pasa el turno.',
    ),
    say(
      [{ faces: [null, 'lion', null] }],
      'Decore as cartas dos outros: elas não mudam de lugar.',
      'Remember what others flip: the cards never move.',
      'Memoriza las cartas de los demás: no cambian de lugar.',
    ),
  ],
  taps: [
    no(
      ['3', '2', '1', { screen: 'wait' }],
      'Durante a contagem ainda não vale.',
      'Taps during the countdown do not count.',
      'Durante la cuenta atrás todavía no vale.',
    ),
    yes(
      [{ screen: 'go' }, '1', '2', '3'],
      'Verde-limão: cada toque conta. Use vários dedos!',
      'Lime green: every tap counts. Use several fingers!',
      'Verde lima: cada toque cuenta. ¡Usa varios dedos!',
    ),
    say(
      [people(['61', '84', '72'], 1)],
      'Quem fez mais toques ainda ganha 25 extras.',
      'Whoever tapped the most gets 25 extra.',
      'Quien tocó más veces gana 25 extra.',
    ),
  ],
  bomb: [
    yes(
      [SUM, '>', { bomb: true }],
      'Acertou: a bomba passa para outra pessoa.',
      'Right answer: the bomb goes to someone else.',
      'Acertaste: la bomba pasa a otra persona.',
    ),
    no(
      [people(['×']), { bomb: true }],
      'Errou: você espera um instante, com a bomba na mão.',
      'Wrong: you wait a moment, still holding the bomb.',
      'Fallaste: esperas un momento con la bomba en la mano.',
    ),
    say(
      [people(['0', '+50', '+50'], 1)],
      'Explodiu com a raposa: ela fica com zero, e o resto ganha.',
      'It blew up on the fox: zero for them, points for the rest.',
      'Explotó con el zorro: cero para él, y el resto gana.',
    ),
  ],
  draw: [
    yes(
      [people(['?', '!'], 1), '>', '+100'],
      'Digite quantos palpites quiser. Acertar cedo vale mais.',
      'Guess as often as you like. Early answers score more.',
      'Prueba las veces que quieras. Acertar pronto vale más.',
    ),
    no(
      ['ABC 123'],
      'Quem desenha não pode escrever letras nem números.',
      'The artist cannot write letters or numbers.',
      'Quien dibuja no puede escribir letras ni números.',
    ),
    say(
      [people(['+150', '!', '!'], 0)],
      'Se todos acertarem, quem desenhou ganha 150.',
      'If everyone gets it, the artist earns 150.',
      'Si todos aciertan, quien dibujó gana 150.',
    ),
  ],
  friends: [
    say(
      [people(['?', '...', '...'], 0)],
      'A pergunta é sobre a raposa: os outros respondem.',
      'The question is about the fox: the others answer.',
      'La pregunta es sobre el zorro: los demás responden.',
    ),
    say(
      [{ options: ['A', 'B', 'C'], right: 1 }],
      'Capriche nas erradas: elas precisam parecer verdade.',
      'Make the wrong answers believable.',
      'Esmérate en las falsas: deben parecer verdad.',
    ),
    yes(
      [people(['+100', '!', '!'], 0)],
      'Todos acertaram sobre você? São 100 pontos.',
      'Everyone got yours right? That is 100 points.',
      '¿Todos acertaron sobre ti? Son 100 puntos.',
    ),
  ],
  boss: [
    yes(
      [SUM, '>', { boss: true }],
      'Cada acerto tira vida do chefão e vale 10 pontos.',
      'Each right answer hurts the boss and is worth 10 points.',
      'Cada acierto le quita vida al jefe y vale 10 puntos.',
    ),
    no(
      [people(['×']), '>', people(['−', '−', '−'])],
      'Cada erro tira energia do grupo inteiro.',
      'Each mistake drains the energy of the whole group.',
      'Cada error quita energía a todo el grupo.',
    ),
    yes(
      [{ boss: true }, { inks: [0] }, '>', { inks: [0] }],
      'Ataque! A tela grande mostrou vermelho: todos tocam no vermelho.',
      'Attack! The big screen shows red: everyone taps red.',
      '¡Ataque! La pantalla grande muestra rojo: todos tocan el rojo.',
    ),
  ],
  defuse: [
    say(
      [{ symbols: [3] }, '=', { inks: [1] }],
      'Uma linha do manual: esta forma pede esta cor.',
      'One line of the manual: this shape needs this color.',
      'Una línea del manual: esta forma pide este color.',
    ),
    yes(
      [people(['?', '!', '...'], 1)],
      'A raposa descreve a bomba, e o panda acha no manual dele.',
      'The fox describes the bomb, and the panda looks it up.',
      'El zorro describe la bomba y el panda busca en su manual.',
    ),
    no(
      [{ bomb: true }, '−10 s'],
      'Botão errado: o relógio perde 10 segundos.',
      'Wrong button: the clock loses 10 seconds.',
      'Botón equivocado: el reloj pierde 10 segundos.',
    ),
  ],
  tune: [
    say(
      [{ point: 85 }],
      'De frio a quente, o ponto está aqui: a dica pode ser “sopa”.',
      'From cold to hot, the point is here: a hint could be “soup”.',
      'De frío a caliente, el punto está aquí: una pista es “sopa”.',
    ),
    yes(
      [people(['70', '90']), '=', '80'],
      'Vale a média das marcas. A até 5 do ponto: 100 para todos.',
      'The average counts. Within 5 of the point: 100 for all.',
      'Vale la media. A 5 o menos del punto: 100 para todos.',
    ),
    say(
      [people(['+25', '0', '0'], 0)],
      'Média longe demais? Só quem marcou mais perto ganha 25.',
      'Average too far off? Only the closest marker gets 25.',
      '¿Media muy lejos? Solo quien marcó más cerca gana 25.',
    ),
  ],
  tug: [
    yes(
      [SUM, '>', { rope: -40 }],
      'Cada acerto puxa o nó para o seu lado.',
      'Each right answer pulls the knot to your side.',
      'Cada acierto tira del nudo hacia tu lado.',
    ),
    no(
      [people(['×']), '1,5 s'],
      'Errou: você solta a corda por um segundo e meio.',
      'Wrong: you let go of the rope for a second and a half.',
      'Fallaste: sueltas la cuerda un segundo y medio.',
    ),
    say(
      [{ rope: -90 }, '+100'],
      'Nó na ponta: a rodada é do time, 100 para cada um.',
      'Knot at the end: your team wins, 100 for each of you.',
      'Nudo en la punta: gana tu equipo, 100 para cada uno.',
    ),
  ],
  escape: [
    say(
      [people(['4', '+3', '−2']), '>', '4 7 5'],
      'Código: um sabe o 4, outro que o próximo é 3 a mais...',
      'Code: one knows the 4, another that the next is 3 more...',
      'Código: uno sabe el 4, otro que el siguiente es 3 más...',
    ),
    say(
      [{ symbols: [3, 5] }, '>', { symbols: [7] }],
      'Ordem: a pista diz qual vem primeiro e qual vem depois.',
      'Order: the clues say which comes first and what follows.',
      'Orden: las pistas dicen cuál va primero y cuál sigue.',
    ),
    say(
      [{ options: ['1', '2', '3', '4'], right: 3 }],
      'Portas: descartem pela cor e pela forma até sobrar uma.',
      'Doors: rule them out by color and shape until one is left.',
      'Puertas: descarten por color y forma hasta que quede una.',
    ),
    say(
      [{ symbols: [0] }, '+', { symbols: [3] }, '=', '7'],
      'Soma: cada pista diz quanto vale um símbolo.',
      'Sum: each clue tells you what a symbol is worth.',
      'Suma: cada pista dice cuánto vale un símbolo.',
    ),
    no(
      [people(['×']), '−15 s'],
      'Chutou errado: o relógio perde 15 segundos.',
      'Wrong guess: the clock loses 15 seconds.',
      'Intento fallido: el reloj pierde 15 segundos.',
    ),
    yes(
      [people(['+100', '+100', '+100'])],
      'Cada cadeado vale 25. Escapar vale mais 100 para todos.',
      'Each lock is worth 25. Escaping gives everyone 100 more.',
      'Cada candado vale 25. Escapar da 100 más a todos.',
    ),
  ],
  house: [
    say(
      [people(['?', '...', '...'], 0)],
      'Quem escreveu apresenta. Os outros respondem.',
      'The author hosts. Everyone else answers.',
      'Quien escribió presenta. Los demás responden.',
    ),
    FASTER,
    GUESS_AWAY,
  ],
  maze: [
    say(
      [people(['', '']), { arrows: [0, 1] }, '+', { arrows: [2, 3] }],
      'Um só sobe e vai à direita. O outro desce e vai à esquerda.',
      'One can only go up and right. The other, down and left.',
      'Uno solo sube y va a la derecha. El otro baja y va a la izquierda.',
    ),
    yes(
      [grid('g.#', '#.*', '##.'), '>', '+10'],
      'Passar pela estrela vale 10 pontos para todos.',
      'Passing over a star is worth 10 points for everyone.',
      'Pasar por la estrella vale 10 puntos para todos.',
    ),
    yes(
      [grid('#..', '#.#', '.gE'), '>', '+100'],
      'Chegar à saída vale 100 para cada um.',
      'Reaching the exit is worth 100 for each of you.',
      'Llegar a la salida vale 100 para cada uno.',
    ),
  ],
  silent: [
    yes(
      ['12', '>', '30', '>', '47'],
      'Do menor para o maior, sem falar: 10 pontos por carta.',
      'Lowest to highest, no talking: 10 points per card.',
      'De menor a mayor, sin hablar: 10 puntos por carta.',
    ),
    no(
      [people(['30', '12'])],
      'A raposa soltou o 30, e o panda tinha o 12: uma vida a menos.',
      'The fox played 30, but the panda had 12: one life lost.',
      'El zorro soltó el 30 y el panda tenía el 12: una vida menos.',
    ),
    say(
      [people(['3', '95'])],
      'Número baixo? Jogue logo. Número alto? Espere bastante.',
      'Low number? Play it soon. High number? Wait a while.',
      '¿Número bajo? Juega pronto. ¿Alto? Espera bastante.',
    ),
  ],
  four: [
    yes(
      [grid('....', '....', '0.0.', '3333')],
      'Quatro deitadas: venceu!',
      'Four across: you win!',
      'Cuatro en horizontal: ¡ganaste!',
    ),
    yes(
      [grid('3...', '3...', '30..', '300.')],
      'Quatro em pé: venceu!',
      'Four in a column: you win!',
      'Cuatro en vertical: ¡ganaste!',
    ),
    yes(
      [grid('...3', '..30', '.300', '3003')],
      'Quatro na diagonal: venceu!',
      'Four on a diagonal: you win!',
      'Cuatro en diagonal: ¡ganaste!',
    ),
    say(
      [grid('.3..', '....', '.0..', '30..'), '>', grid('....', '.3..', '.0..', '30..')],
      'Você escolhe só a coluna: a ficha cai até embaixo.',
      'You only pick the column: the disc drops to the bottom.',
      'Solo eliges la columna: la ficha cae hasta abajo.',
    ),
    no(
      [grid('....', '....', '33..', '000.')],
      'Três do rival e uma ponta livre: bloqueie já!',
      'Three for your rival and an open end: block it now!',
      'Tres del rival y una punta libre: ¡bloquea ya!',
    ),
    say(
      [people(['+50', '+50'])],
      'Tabuleiro cheio sem linha: empate, 50 para cada um.',
      'Full board, no line: a tie, 50 each.',
      'Tablero lleno sin línea: empate, 50 para cada uno.',
    ),
  ],
  mines: [
    yes(
      [{ field: '111.*1111' }],
      'Só uma casa fechada perto do 1? A mina está nela.',
      'Only one closed cell next to the 1? The mine is there.',
      '¿Solo una casilla cerrada junto al 1? La mina está ahí.',
    ),
    say(
      [{ field: '..1..1110' }, '>', { field: '*.1..1110' }],
      'Achou uma mina: 10 pontos e mais uma jogada.',
      'Found a mine: 10 points and another move.',
      'Encontraste una mina: 10 puntos y otra jugada.',
    ),
    no(
      [{ field: '...2.....' }, '>', people(['...'])],
      'Abriu uma casa sem mina? A vez passa, e o número ajuda os outros.',
      'Opened an empty cell? The turn passes, and the number helps the rest.',
      '¿Abriste una casilla vacía? Pasa el turno, y el número ayuda a los demás.',
    ),
  ],
  dots: [
    yes(
      [{ dots: [0, 2, 4] }, '>', { dots: [0, 2, 4, 5], owner: 0 }],
      'O quarto lado fecha o quadrado: 10 pontos e outra jogada.',
      'The fourth side closes the box: 10 points and another move.',
      'El cuarto lado cierra el cuadro: 10 puntos y otra jugada.',
    ),
    no(
      [{ dots: [0, 4] }, '>', { dots: [0, 2, 4] }],
      'O terceiro lado entrega o quadrado para o próximo.',
      'The third side hands the box to the next player.',
      'El tercer lado le regala el cuadro al siguiente.',
    ),
    say(
      [people(['+140', '+90', '+60'], 0)],
      'Quem fecha mais quadrados ganha 50 pontos a mais.',
      'Whoever closes the most boxes earns 50 extra.',
      'Quien cierra más cuadros gana 50 puntos extra.',
    ),
  ],
  chess: [
    say(
      [tableArt('chess', ['.n..', '....', 'P...', 'NBRQ'])],
      'Toque na peça: os pontos mostram aonde ela pode ir. Toque no destino.',
      'Tap a piece: the dots show where it can go. Then tap the target.',
      'Toca una pieza: los puntos muestran adónde puede ir. Luego toca el destino.',
    ),
    no(
      [tableArt('chess', ['.k..', '....', '.r..', '.K..'], [1, 9], true)],
      'Rei vermelho é xeque: você só pode fazer lances que o salvem.',
      'A red king is in check: you can only make moves that save it.',
      'Rey rojo es jaque: solo puedes hacer jugadas que lo salven.',
    ),
    yes(
      [
        tableArt('chess', ['.Pk.', '....', '....', '..K.']),
        '>',
        tableArt('chess', ['.Qk.', '....', '....', '..K.']),
      ],
      'O peão que chega ao outro lado vira dama.',
      'A pawn that reaches the other side becomes a queen.',
      'El peón que llega al otro lado se convierte en dama.',
    ),
    yes(
      [people(['24', '19'], 0)],
      'Sem mate em 100 lances, vence quem tem mais pontos em peças: dama 9, torre 5, bispo e cavalo 3, peão 1.',
      'No mate in 100 moves? Most piece points wins: queen 9, rook 5, bishop and knight 3, pawn 1.',
      'Sin mate en 100 jugadas, gana quien tiene más puntos en piezas: dama 9, torre 5, alfil y caballo 3, peón 1.',
    ),
  ],
  checkers: [
    yes(
      [
        tableArt('checkers', ['....', '..o.', '.O..', '....']),
        '>',
        tableArt('checkers', ['...O', '....', '....', '....']),
      ],
      'Pule por cima para tomar. Vale para a frente e para trás.',
      'Jump over to capture, forwards or backwards.',
      'Salta por encima para capturar, hacia adelante o hacia atrás.',
    ),
    say(
      [tableArt('checkers', ['...o', 'o...', '.o.o', 'O...'])],
      'Tomar é obrigatório, e sempre pelo caminho que toma mais peças.',
      'Capturing is mandatory, always along the path that takes the most.',
      'Capturar es obligatorio, siempre por el camino que toma más piezas.',
    ),
    yes(
      [
        tableArt('checkers', ['....', '..O.', '....', '....']),
        '>',
        tableArt('checkers', ['...D', '....', '....', '....']),
      ],
      'Chegou ao outro lado? Vira dama e anda quantas casas quiser.',
      'Reached the other side? It becomes a king and slides any distance.',
      '¿Llegó al otro lado? Se convierte en dama y avanza cuanto quiera.',
    ),
    say(
      [people(['5', '3'], 0)],
      'Vence quem deixa o rival sem lances ou tem mais peças depois de 100.',
      'Win by leaving your rival with no moves, or with more pieces after 100.',
      'Gana quien deja al rival sin jugadas o tiene más piezas tras 100.',
    ),
  ],
  reversi: [
    yes(
      [
        tableArt('reversi', ['....', 'Ooo.', '....', '....']),
        '>',
        tableArt('reversi', ['....', 'OOOO', '....', '....'], [7, 7]),
      ],
      'Feche as peças do rival entre duas suas: elas viram suas.',
      'Trap rival discs between two of yours: they turn into yours.',
      'Encierra las fichas del rival entre dos tuyas: se vuelven tuyas.',
    ),
    say(
      [tableArt('reversi', ['O..O', '....', '....', 'O..O'])],
      'Um canto nunca mais vira. Lute por eles!',
      'A corner can never be flipped. Fight for them!',
      'Una esquina ya nunca cambia. ¡Lucha por ellas!',
    ),
    say(
      [people(['...', '×'], 0)],
      'Sem onde jogar, a vez passa sozinha para o rival.',
      'With nowhere to play, your turn passes automatically.',
      'Sin dónde jugar, el turno pasa solo al rival.',
    ),
  ],
  ultimate: [
    yes(
      [grid('XXX', 'OO.', '...')],
      'Três em linha: o tabuleiro pequeno é seu.',
      'Three in a row: the small board is yours.',
      'Tres en línea: el tablero pequeño es tuyo.',
    ),
    say(
      [{ ultimate: superBoard({ 4: '..X......' }, '', 2, 38) }],
      'Jogou no canto de cima à direita? O rival vai para o tabuleiro desse canto.',
      'Played the top right cell? Your rival goes to the top right board.',
      '¿Jugaste arriba a la derecha? El rival va al tablero de esa esquina.',
    ),
    say(
      [{ ultimate: superBoard({ 4: 'X........' }, 'O........', null, 36) }],
      'O tabuleiro de destino já acabou? A escolha é livre.',
      'Is that board already finished? Then play anywhere.',
      '¿Ese tablero ya terminó? Se juega donde sea.',
    ),
    yes(
      [{ ultimate: superBoard({}, 'XO.OX...X', -1) }],
      'Três tabuleiros seus em linha: venceu o jogo!',
      'Three of your boards in a row: you win the game!',
      'Tres tableros tuyos en línea: ¡ganaste el juego!',
    ),
    no(
      [{ ultimate: superBoard({ 2: 'OO.......', 4: '..X......' }, '', 2, 38) }],
      'Cuidado: não mande o rival para onde ele já tem duas.',
      'Careful: do not send your rival where they already have two.',
      'Cuidado: no mandes al rival a donde ya tiene dos.',
    ),
    say(
      [people(['+50', '+50'])],
      'Acabaram as casas sem ninguém fechar a linha: empate, 50 para cada um.',
      'No cells left and no line: a tie, 50 each.',
      'Se acabaron las casillas sin línea: empate, 50 para cada uno.',
    ),
  ],
  conquest: [
    yes(
      [grid('PP.', 'P..', '...'), '>', grid('PPP', 'P..', '...')],
      'Só vale casa encostada em uma do seu time.',
      'Only cells touching your team can be taken.',
      'Solo valen casillas pegadas a las de tu equipo.',
    ),
    yes(
      [grid('PPL', '.PL'), '>', grid('PPP', '.PL')],
      'A casa é do rival? Dá para roubar.',
      'Does your rival own it? You can steal it.',
      '¿Es del rival? Se la puedes robar.',
    ),
    say(
      [grid('P*L'), '=', '3'],
      'Cada estrela conta como três casas no fim.',
      'Each star counts as three cells at the end.',
      'Cada estrella cuenta como tres casillas al final.',
    ),
  ],
  duel: [
    yes(
      [people(['5', '3'], 0)],
      'Cinco acertos primeiro: 100 pontos, e continua no duelo.',
      'First to five: 100 points, and you stay in the duel.',
      'Cinco aciertos primero: 100 puntos, y sigues en el duelo.',
    ),
    no(
      [people(['×']), '1,5 s'],
      'Errou: espere um segundo e meio para tentar outra.',
      'Wrong: wait a second and a half before the next one.',
      'Fallaste: espera un segundo y medio para seguir.',
    ),
    say(
      [people(['', '', '+50'], 2)],
      'Está assistindo? Aposte: acertar o vencedor vale 50.',
      'Watching? Place a bet: picking the winner is worth 50.',
      '¿Estás mirando? Apuesta: acertar al ganador vale 50.',
    ),
  ],
  cave: [
    say(
      [{ chest: 'open' }, '>', people(['+4', '+4', '+4'])],
      'O tesouro de cada passo é dividido entre quem está lá dentro.',
      'The treasure of each step is split among those inside.',
      'El tesoro de cada paso se reparte entre los que están dentro.',
    ),
    yes(
      [people(['+9', '?', '?'], 0)],
      'Saiu? O que você carrega está salvo, e as sobras do chão também são suas.',
      'Out? What you carry is safe, and the leftovers on the floor are yours.',
      '¿Saliste? Lo que llevas está a salvo, y las sobras del suelo son tuyas.',
    ),
    no(
      [people(['+9', '×', '×'])],
      'Apareceu uma armadilha repetida: quem ficou perde o que carregava.',
      'The same trap twice: everyone still inside loses what they carry.',
      'Salió una trampa repetida: quien se quedó pierde lo que llevaba.',
    ),
    say(
      [people(['1', '=', '+5'])],
      'Cada pedra salva vale 5 pontos.',
      'Each gem you bring out is worth 5 points.',
      'Cada gema que sacas vale 5 puntos.',
    ),
  ],
  bridge: [
    say(
      [grid('f...', '....'), '>', grid('.f..', '....')],
      'Em cada par, só um dos vidros aguenta. Escolha em cima ou embaixo.',
      'Only one pane of each pair holds. Pick top or bottom.',
      'En cada par, solo un cristal aguanta. Elige arriba o abajo.',
    ),
    no(
      [grid('..X.', '.f..'), '>', grid('f...', '....')],
      'O vidro quebrou? Você volta ao começo da ponte.',
      'The pane broke? You go back to the start.',
      '¿Se rompió el cristal? Vuelves al principio del puente.',
    ),
    yes(
      [grid('.p..', 'f...'), '>', grid('.p..', '....')],
      'O vidro quebrado volta inteiro: lembre onde os outros caíram.',
      'Broken panes come back whole: remember where others fell.',
      'El cristal roto vuelve entero: recuerda dónde cayeron los demás.',
    ),
    say(
      [people(['...', '+10', ''], 1)],
      'Você pode esperar 3 vezes por ponte. Quem descobre um vidro firme ganha 10.',
      'You can wait 3 times per bridge. Finding a safe pane first is worth 10.',
      'Puedes esperar 3 veces por puente. Descubrir un cristal firme vale 10.',
    ),
  ],
  chairs: [
    no(
      [people(['♪', '!']), '>', { chairs: [true, true] }],
      'Tocou com a música tocando: você sai atrasado para sentar.',
      'Tapped while the music plays: you start late.',
      'Tocaste con la música sonando: sales tarde a sentarte.',
    ),
    yes(
      [{ chairs: [false, true, false] }],
      'As cadeiras aparecem em lugares sorteados. Cada uma é de quem tocar antes.',
      'Chairs show up in random spots. Each one goes to the first tap.',
      'Las sillas aparecen en lugares al azar. Cada una es de quien toca antes.',
    ),
    say(
      [people(['+100', '+50', '0'], 0)],
      'Quanto mais tempo você fica no jogo, mais pontos ganha.',
      'The longer you stay in, the more points you earn.',
      'Cuanto más tiempo sigues en juego, más puntos ganas.',
    ),
  ],
  statue: [
    yes(
      [{ doll: false }, '>', { screen: 'go' }],
      'Boneca de costas: segure o botão e corra.',
      'The doll looks away: hold the button and run.',
      'Muñeca de espaldas: mantén el botón y corre.',
    ),
    no(
      [{ doll: true }, '>', people(['0%'])],
      'Ela virou e você ainda corria? De volta ao começo.',
      'She turned and you were still running? Back to the start.',
      '¿Se giró y seguías corriendo? Al principio otra vez.',
    ),
    say(
      [people(['+100', '+75', '+50'], 0)],
      'Os três primeiros a chegar pontuam mais. Os outros ganham pelo caminho andado.',
      'The first three to arrive score the most. The rest earn for the distance covered.',
      'Los tres primeros en llegar puntúan más. El resto gana por lo recorrido.',
    ),
  ],
  cups: [
    say(
      [{ cups: 3, ball: 0 }, '>', { cups: 3 }],
      'Depois que o copo desce, a bolinha só anda junto com ele.',
      'Once the cup comes down, the ball only moves with it.',
      'Cuando el vaso baja, la bolita solo se mueve con él.',
    ),
    say(
      [{ cups: 5 }],
      'Começa com 3 copos e chega a 5, com mais trocas a cada rodada.',
      'It starts with 3 cups and goes up to 5, with more swaps each round.',
      'Empieza con 3 vasos y llega a 5, con más cambios en cada ronda.',
    ),
    yes(
      [people(['+150', '+125', '0'], 0)],
      'Acertar vale 100, e responder antes vale até 50 a mais.',
      'A right answer is worth 100, plus up to 50 for speed.',
      'Acertar vale 100, y responder antes suma hasta 50.',
    ),
  ],
  slap: [
    yes(
      [{ text: '5' }, suits([5, 0])],
      'A contagem está no 5 e saiu um 5: bata!',
      'The count is at 5 and a 5 came up: slap!',
      'La cuenta va por el 5 y salió un 5: ¡golpea!',
    ),
    no(
      [{ text: '6' }, suits([9, 1])],
      'Não é igual? Segure a mão. O engano custa 10 pontos.',
      'No match? Hold back. A mistake costs 10 points.',
      '¿No es igual? Aguanta. El error cuesta 10 puntos.',
    ),
    say(
      [people(['+30', '+20', '+10'], 0)],
      'Os três mais rápidos pontuam, e o tempo é medido no seu aparelho.',
      'The three fastest score, and time is measured on your device.',
      'Puntúan los tres más rápidos, y el tiempo se mide en tu dispositivo.',
    ),
  ],
  snakes: [
    no(
      [
        {
          snakes: [
            [24, 27],
            [4, 28, 30],
          ],
        },
        '!',
      ],
      'Bateu na parede, em outra cobra ou em você? Está fora.',
      'Hit a wall, another snake or yourself? You are out.',
      '¿Chocaste con la pared, con otra o contigo? Estás fuera.',
    ),
    yes(
      [
        {
          snakes: [
            [24, 28, 4],
            [6, 2],
          ],
        },
      ],
      'Passe na frente: quem vem atrás não consegue frear.',
      'Cut in front: whoever follows cannot brake.',
      'Cruza por delante: quien viene detrás no puede frenar.',
    ),
    say(
      [{ snakes: [[24, 28]] }],
      'Quem sai libera o espaço que ocupava, e o passo acelera.',
      'Whoever leaves frees up space, and the pace picks up.',
      'Quien sale libera su espacio, y el ritmo se acelera.',
    ),
  ],
  greed: [
    yes(
      [dice([2, 2, 2], [0, 1, 2]), '>', people(['200'])],
      'Três iguais valem 100 vezes o número. Três 1 valem 1000.',
      'Three of a kind is worth 100 times the number. Three 1s are worth 1000.',
      'Tres iguales valen 100 veces el número. Tres 1 valen 1000.',
    ),
    no(
      [dice([2, 4, 6]), '>', people(['0'])],
      'Nada que valha ponto: a rodada acaba em zero.',
      'Nothing that scores: the round ends at zero.',
      'Nada que valga puntos: la ronda termina en cero.',
    ),
    say(
      [dice([1, 5], [0, 1]), '>', dice([0, 0, 0, 0])],
      'Todos os dados valeram? Você ganha os seis de volta.',
      'Did every die score? You get all six back.',
      '¿Valieron todos los dados? Recuperas los seis.',
    ),
  ],
  letters: [
    yes(
      [{ text: 'G' }, '>', people(['Gato'])],
      'Tema "Animal": Gato queima a letra G.',
      'Topic "Animal": Goat burns the letter G.',
      'Tema "Animal": Gato quema la letra G.',
    ),
    no(
      [{ text: 'G' }, '>', people(['Galo', '!'])],
      'O G já saiu? Pense em outra letra.',
      'Is G gone already? Think of another letter.',
      '¿Ya salió la G? Piensa en otra letra.',
    ),
    say(
      [people(['...', 'X', 'X'])],
      'A maioria pode recusar uma palavra errada. A vez volta para quem escreveu.',
      'The majority can reject a wrong word. The turn goes back to its author.',
      'La mayoría puede rechazar una palabra mala. El turno vuelve a quien la escribió.',
    ),
  ],
  unique: [
    yes(
      [people(['8', '5', '5'], 0)],
      'Só você escolheu o 8? Ele vale 80 pontos.',
      'Only you picked 8? It is worth 80 points.',
      '¿Solo tú elegiste el 8? Vale 80 puntos.',
    ),
    no(
      [people(['8', '8', '5'], 2)],
      'Número repetido não vale nada para ninguém.',
      'A repeated number is worth nothing to anyone.',
      'Un número repetido no vale nada para nadie.',
    ),
    say(
      [people(['+80', '+100', '0'], 1)],
      'O maior número sozinho ganha 50 a mais.',
      'The highest number picked alone earns 50 extra.',
      'El número más alto elegido por uno solo gana 50 más.',
    ),
  ],
  rps: [
    yes(
      [{ hands: [1] }, '>', { hands: [0] }],
      'Papel ganha de pedra.',
      'Paper beats rock.',
      'Papel gana a piedra.',
    ),
    yes(
      [{ hands: [2] }, '>', { hands: [1] }],
      'Tesoura ganha de papel.',
      'Scissors beat paper.',
      'Tijera gana a papel.',
    ),
    yes(
      [{ hands: [0] }, '>', { hands: [2] }],
      'Pedra ganha de tesoura.',
      'Rock beats scissors.',
      'Piedra gana a tijera.',
    ),
    say(
      [{ hands: [1] }, '=', { hands: [1] }],
      'Iguais: ninguém pontua, e jogam de novo.',
      'Same hand: no point, play again.',
      'Iguales: nadie puntúa, y juegan otra vez.',
    ),
    yes(
      [people(['2', '1'], 0)],
      'Dois pontos vencem o confronto e valem 30.',
      'Two points win the match and are worth 30.',
      'Dos puntos ganan el duelo y valen 30.',
    ),
    say(
      [people(['+100', '+20', '+20'], 0)],
      'Perdeu? Torça! O campeão leva 100, e a torcida dele, 20.',
      'Out? Cheer! The champion gets 100, and their fans 20.',
      '¿Perdiste? ¡Anima! El campeón gana 100 y su afición, 20.',
    ),
  ],
  spies: [
    say(
      [people(['“...” 2'], 0), '>', grid('..P', 'P..')],
      'Dica e número: duas palavras do time combinam com ela.',
      'Hint and number: two of your words match it.',
      'Pista y número: dos palabras del equipo encajan.',
    ),
    yes(
      [grid('P'), '>', '+10'],
      'Palavra do seu time: 10 pontos, e dá para continuar.',
      'Your own word: 10 points, and you may keep going.',
      'Palabra de tu equipo: 10 puntos, y pueden seguir.',
    ),
    no(
      [grid('L')],
      'Palavra do rival: vocês ajudaram eles, e a vez passa.',
      'A rival word: you helped them, and the turn passes.',
      'Palabra del rival: los ayudaron, y pasa el turno.',
    ),
    say(
      [grid('.')],
      'Palavra neutra: não é de ninguém, mas a vez passa.',
      'A neutral word: nobody owns it, but the turn passes.',
      'Palabra neutral: no es de nadie, pero pasa el turno.',
    ),
    no(
      [{ bomb: true }],
      'A bomba! O outro time vence a rodada na hora.',
      'The bomb! The other team wins the round at once.',
      '¡La bomba! El otro equipo gana la ronda al instante.',
    ),
    no(
      [people(['PIZZA']), '=', 'PIZZA'],
      'O capitão não pode dizer uma palavra que está na mesa.',
      'The captain cannot say a word that is on the table.',
      'El capitán no puede decir una palabra que está en la mesa.',
    ),
  ],
  ship: [
    say(
      [people(['!', '']), '>', { symbols: [7] }],
      'A ordem está com a raposa, e o botão, com o panda. Grite!',
      'The fox has the order, the panda has the button. Shout!',
      'El zorro tiene la orden, y el panda, el botón. ¡Grita!',
    ),
    yes(
      [people(['+10', '+10'])],
      'Feito a tempo: 10 para quem leu e 10 para quem apertou.',
      'Done in time: 10 for the reader and 10 for the presser.',
      'A tiempo: 10 para quien leyó y 10 para quien pulsó.',
    ),
    no(
      ['100', '>', '92'],
      'Ordem vencida tira 8 do casco. Botão errado tira 4.',
      'A missed order costs 8 hull. A wrong button costs 4.',
      'Orden vencida quita 8 al casco. Botón erróneo quita 4.',
    ),
  ],
  domino: [
    yes(
      [tiles([3, 5], [5, 1])],
      'Cinco com cinco: encaixa.',
      'Five meets five: it fits.',
      'Cinco con cinco: encaja.',
    ),
    no(
      [tiles([3, 5], [2, 4])],
      'Cinco com dois: não encaixa.',
      'Five meets two: it does not fit.',
      'Cinco con dos: no encaja.',
    ),
    say(
      [tiles([6, 3]), '>', tiles([3, 5]), '<', tiles([5, 1])],
      'Dá para jogar em qualquer uma das duas pontas.',
      'You can play on either end of the chain.',
      'Puedes jugar en cualquiera de las dos puntas.',
    ),
    say(
      [people(['+1', '+2', '+3'])],
      'Nenhuma serve? O jogo compra até três e depois passa.',
      'Nothing fits? The game draws up to three, then passes.',
      '¿Ninguna sirve? El juego roba hasta tres y luego pasa.',
    ),
    yes(
      [people(['0', '3', '5'], 0)],
      'Ficou sem peças: venceu, 100 pontos.',
      'No tiles left: you win 100 points.',
      'Sin fichas: ganaste, 100 puntos.',
    ),
    say(
      [tiles([0, 1]), '<', tiles([6, 5])],
      'Travou? Vence quem tem a menor soma na mão.',
      'Blocked? The lowest total in hand wins.',
      '¿Se trabó? Gana quien tiene la menor suma en la mano.',
    ),
  ],
  race: [
    yes(
      [people(['5', '4', '3'])],
      'Todos diferentes: cada um anda o que escolheu.',
      'All different: everyone moves what they picked.',
      'Todos diferentes: cada uno avanza lo que eligió.',
    ),
    no(
      [people(['5', '5']), '>', people(['4', '4'])],
      'Dois escolheram 5: cada um anda uma casa a menos.',
      'Two picked 5: each of them moves one cell less.',
      'Dos eligieron 5: cada uno avanza una casilla menos.',
    ),
    say(
      [grid('.f+..'), '>', grid('....f')],
      'Parou no +2: anda mais duas casas.',
      'Landed on +2: move two more cells.',
      'Caíste en +2: avanzas dos casillas más.',
    ),
    say(
      [grid('...f-'), '>', grid('..f..')],
      'Parou no −2: volta duas casas.',
      'Landed on −2: go back two cells.',
      'Caíste en −2: retrocedes dos casillas.',
    ),
    yes(
      [{ race: true, marks: ['star'] }, '=', '+15'],
      'Parou na estrela: 15 pontos.',
      'Landed on a star: 15 points.',
      'Caíste en la estrella: 15 puntos.',
    ),
    say(
      [grid('f..p'), { race: true, marks: ['swap'] }, grid('p..f')],
      'Troca: você assume o lugar de quem está logo à frente.',
      'Swap: you take the place of whoever is just ahead.',
      'Cambio: tomas el lugar de quien va justo delante.',
    ),
  ],
  sumo: [
    say(
      [{ arrows: [0, 1, 1] }, '>', grid('...', 'xxf', 'f..')],
      'O plano: uma casa para cima e duas para a direita.',
      'The plan: one cell up and two to the right.',
      'El plan: una casilla arriba y dos a la derecha.',
    ),
    yes(
      [grid('.fp.'), '>', grid('..fp')],
      'Andou contra alguém: empurra uma casa.',
      'Walked into someone: you push them one cell.',
      'Chocaste con alguien: lo empujas una casilla.',
    ),
    yes(
      [grid('..fp'), '>', grid('...f'), '+30'],
      'Na borda, o empurrão derruba: 30 pontos.',
      'At the edge, a push knocks them off: 30 points.',
      'En el borde, el empujón derriba: 30 puntos.',
    ),
    say(
      [grid('fpg.'), '>', grid('.fpg')],
      'Uma fila inteira também anda com o empurrão.',
      'A whole row moves with one push too.',
      'Una fila entera también se mueve con el empujón.',
    ),
    no(
      [grid('f....', '.....', '.....'), '>', grid('     ', ' ... ', '     ')],
      'A borda cai com o tempo. Quem está nela cai junto!',
      'The edge falls over time, with anyone standing on it!',
      'El borde se cae con el tiempo, ¡con quien esté encima!',
    ),
    yes(
      [grid('.f.'), '+100'],
      'Só sobrou você de pé: 100 pontos.',
      'You are the last one standing: 100 points.',
      'Solo quedas tú en pie: 100 puntos.',
    ),
  ],
  fleet: [
    say(
      [sea([{ cell: 12, hit: false }])],
      'Tiro na água: não havia nada ali.',
      'Splash: there was nothing there.',
      'Agua: ahí no había nada.',
    ),
    yes(
      [sea([{ cell: 19, hit: true }]), '+10'],
      'Acertou um navio: 10 pontos.',
      'You hit a ship: 10 points.',
      'Tocado: 10 puntos.',
    ),
    yes(
      [
        sea(
          [
            { cell: 19, hit: true },
            { cell: 20, hit: true },
          ],
          [{ cells: [19, 20], sunk: true }],
        ),
        '+20',
      ],
      'Acertou todas as partes: afundou, 20 a mais.',
      'Every part hit: it sinks, 20 more.',
      'Todas las partes tocadas: hundido, 20 más.',
    ),
    say(
      [
        sea([
          { cell: 18, hit: false },
          { cell: 19, hit: true },
          { cell: 11, hit: false },
        ]),
      ],
      'O resto do navio está ao lado do acerto: mire em volta.',
      'The rest of the ship is next to the hit: aim around it.',
      'El resto del barco está al lado: apunta alrededor.',
    ),
    say(
      [
        sea(
          [],
          [
            { cells: [9, 10, 11], sunk: false },
            { cells: [29, 37], sunk: false },
          ],
        ),
      ],
      'Navios ficam deitados ou em pé e nunca se encostam.',
      'Ships lie across or down, and never touch each other.',
      'Los barcos van en horizontal o vertical y nunca se tocan.',
    ),
    yes(
      [people(['A1', 'B4', 'E2'])],
      'Combinem as miras: todos os tiros do time caem juntos.',
      'Plan your shots: the whole team fires at once.',
      'Coordinen: todos los tiros del equipo caen juntos.',
    ),
  ],
  tycoon: [
    say(
      [{ options: ['2', '5'], right: 1 }, '>', grid('f....$')],
      'Dois números: escolha o que leva ao lugar melhor.',
      'Two numbers: pick the one that lands you somewhere better.',
      'Dos números: elige el que te lleve a un lugar mejor.',
    ),
    yes(
      [people(['−80'], 0), '>', grid('P')],
      'Terreno livre: compre, e ele passa a ser seu.',
      'A free lot: buy it, and it is yours.',
      'Terreno libre: cómpralo y será tuyo.',
    ),
    no(
      [people(['−32', '+32'], 1)],
      'Terreno do panda, de 80: a raposa paga 32 de aluguel.',
      'The panda owns this 80 lot: the fox pays 32 in rent.',
      'Terreno del panda, de 80: el zorro paga 32 de alquiler.',
    ),
    say(
      ['32', '>', '64', '>', '96'],
      'Caiu no que é seu? Construa: o aluguel sobe a cada nível.',
      'Landed on your own? Build: rent goes up with each level.',
      '¿Caíste en lo tuyo? Construye: el alquiler sube por nivel.',
    ),
    say(
      [people(['120', '200'], 0), '>', grid('P')],
      'Dois querem o mesmo? Fica com quem tem menos dinheiro.',
      'Two want the same lot? The one with less money gets it.',
      '¿Dos quieren el mismo? Se lo queda quien tiene menos dinero.',
    ),
    yes(
      [people(['+60'], 0)],
      'Cada volta completa na cidade rende 60.',
      'Every full lap around the city pays 60.',
      'Cada vuelta completa a la ciudad da 60.',
    ),
  ],
  auction: [
    yes(
      [people(['40', '25', '10'], 0)],
      'O maior lance leva o baú e paga o que ofereceu.',
      'The highest bid takes the chest and pays that amount.',
      'La puja más alta se lleva el cofre y paga lo ofrecido.',
    ),
    say(
      [people(['40', '40', '25'], 2)],
      'Dois lances de 40 se anulam: o sapo leva com 25!',
      'Two bids of 40 cancel out: the frog wins with 25!',
      'Dos pujas de 40 se anulan: ¡la rana gana con 25!',
    ),
    say(
      [people(['> 50', '< 80']), '>', '50 – 80'],
      'Cada pista é verdade: some a sua à cara dos outros.',
      'Every clue is true: combine yours with what others show.',
      'Cada pista es cierta: une la tuya a la cara de los demás.',
    ),
    no(
      [{ chest: 'open' }, '=', '0'],
      'De vez em quando o baú é falso e não vale nada.',
      'Now and then the chest is a fake, worth nothing.',
      'De vez en cuando el cofre es falso y no vale nada.',
    ),
    say(
      [people(['+10', '+10'])],
      'Não levou? Você recebe 10 moedas para os próximos.',
      'Did not win? You get 10 coins for the next ones.',
      '¿No ganaste? Recibes 10 monedas para los siguientes.',
    ),
    yes(
      [{ chest: 'closed' }, '=', '70'],
      'O valor do baú vira pontos. Moeda guardada não vale.',
      'The chest value becomes points. Saved coins do not.',
      'El valor del cofre da puntos. Las monedas guardadas, no.',
    ),
  ],
  detective: [
    yes(
      [grid('f'), '>', { faces: ['panda'] }, '×'],
      'Visitou uma sala: uma carta de lá está descartada.',
      'You visited a room: one card there is ruled out.',
      'Visitaste una sala: una carta de allí queda descartada.',
    ),
    yes(
      [grid('fp'), '>', people(['!', '!'])],
      'Dois na mesma sala: cada um aprende algo do outro.',
      'Two in the same room: each learns something from the other.',
      'Dos en la misma sala: cada uno aprende algo del otro.',
    ),
    say(
      [{ faces: ['lion', null, null] }],
      'Descartou cinco de um tipo? A que sobrou é a culpada.',
      'Ruled out five of a kind? The one left is guilty.',
      '¿Descartaste cinco de un tipo? La que queda es la culpable.',
    ),
    yes(
      [people(['!!!'], 0), '>', '+150'],
      'Acusou certo quem, com quê e onde: 150 pontos.',
      'Right about who, what and where: 150 points.',
      'Acertaste quién, con qué y dónde: 150 puntos.',
    ),
    no(
      [people(['×'])],
      'Uma das três errada: você não pode mais acusar.',
      'One of the three is wrong: you cannot accuse again.',
      'Una de las tres mal: ya no puedes acusar.',
    ),
    say(
      ['8', '>', '0'],
      'São oito visitas. Se ninguém acertar, vale o que descobriu.',
      'There are eight visits. If nobody solves it, finds count.',
      'Son ocho visitas. Si nadie acierta, vale lo descubierto.',
    ),
  ],
  treasure: [
    say(
      [{ terrains: [0] }, '×', '×', '×'],
      '“Está na praia”: esqueçam o resto da ilha.',
      '“It is on the beach”: forget the rest of the island.',
      '“Está en la playa”: olviden el resto de la isla.',
    ),
    say(
      [{ terrains: [1, 3] }],
      '“Fica ao lado do lago”: só valem casas que encostam nele.',
      '“It is next to the lake”: only cells touching it count.',
      '“Está junto al lago”: solo valen casillas que lo tocan.',
    ),
    say(
      [grid('....', '....', 'PPPP', 'PPPP')],
      '“Metade de baixo”: metade da ilha já está fora.',
      '“Bottom half”: half of the island is already out.',
      '“Mitad de abajo”: media isla ya queda fuera.',
    ),
    say(
      [grid('*..X'), '=', '3'],
      '“A três passos da estrela”: contem as casas no mapa.',
      '“Three steps from the star”: count the cells on the map.',
      '“A tres pasos de la estrella”: cuenten las casillas.',
    ),
    yes(
      [people(['C4', 'C4', 'C4']), '>', { chest: 'open' }],
      'Todos votaram: o grupo cava na casa mais votada.',
      'Everyone voted: the group digs where most votes went.',
      'Todos votaron: el grupo cava en la casilla más votada.',
    ),
    no(
      ['3', '>', '2'],
      'Buraco vazio: uma pá a menos. Três erros acabam a busca.',
      'Empty hole: one shovel less. Three misses end the search.',
      'Hoyo vacío: una pala menos. Tres fallos terminan la búsqueda.',
    ),
  ],
};
