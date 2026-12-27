/** Uma música em dados: 16 compassos de 8 colcheias. */
export interface Tune {
  readonly bpm: number;
  /** Nota MIDI da tônica da melodia. */
  readonly key: number;
  /** Atraso das colcheias fracas, em fração de colcheia. */
  readonly swing: number;
  /** Grau do acorde de cada compasso. */
  readonly chords: string;
  /** Onde o acorde é tocado no compasso. */
  readonly comping: string;
  /** Baixo do compasso: `r` é a fundamental e `f`, a quinta. */
  readonly bass: string;
  /** Um texto por compasso, com graus da escala pentatônica: ela combina com qualquer acorde do tom. */
  readonly melody: readonly string[];
  /** Tom menor, para suspense. */
  readonly minor?: true;
  /** Timbre da melodia: sem ele, sinos macios. */
  readonly lead?: OscillatorType;
  /** Bateria, por passo: `k` bumbo, `s` caixa, `h` chimbal e `.` nada. Sem ela, a de sempre. */
  readonly drums?: string;
}

export const BARS = 16;
export const STEPS = 8;

/** Duas frases no desenho A A' B A', cada uma com 4 compassos. A segunda volta muda só o fim. */
const form = (a: string, b: string, end: string): readonly string[] => {
  const [first, second, close] = [a, b, end].map((text) => text.split(' '));
  const again = [...first!.slice(0, 2), ...close!];
  return [...first!, ...again, ...second!, ...again];
};

export const TUNES: readonly Tune[] = [
  {
    bpm: 88,
    key: 65,
    swing: 0.2,
    chords: '1625162543254321',
    comping: 'x..x....',
    bass: 'r...f...',
    melody: [
      ...['3.5..3..', '2.3.....', '5..3.2..', '1.......', '3.5..6..', '5.3.....', '2..3.2..'],
      ...['........', '6..5.3..', '5.......', '3..2.3..', '2.......', '6..5.3..', '5..3....'],
      ...['2.3.2...', '1.......'],
    ],
  },
  {
    bpm: 76,
    key: 60,
    swing: 0.3,
    chords: '4321432162514321',
    comping: 'x....x..',
    bass: 'r.....f.',
    melody: [
      ...['5...6...', '5..3....', '4...3...', '1.......', '5...6...', '8..6....', '5.4.3...'],
      ...['........', '6..5....', '4..3....', '2...3...', '5.......', '6...5...', '3..2....'],
      ...['2...1...', '1.......'],
    ],
  },
  {
    bpm: 96,
    key: 62,
    swing: 0,
    chords: '1125112544362511',
    comping: 'x..x..x.',
    bass: 'r..rf..f',
    melody: [
      ...['5..4.3..', '........', '2..3.4..', '3.......', '5..4.3..', '6.......', '5..4.2..'],
      ...['........', '6..6.5..', '4.......', '5..5.4..', '3.......', '2..3.4..', '5..4.2..'],
      ...['1.......', '........'],
    ],
  },
  {
    bpm: 84,
    key: 63,
    swing: 0.15,
    chords: '1564156445362511',
    comping: 'x...x...',
    bass: 'r..r.f..',
    melody: [
      ...['3...4.5.', '4.......', '3...2.1.', '3.......', '3...4.5.', '7.......', '6..5.4..'],
      ...['........', '6...6.5.', '4..5....', '5...4.3.', '1.......', '2...3.4.', '2.......'],
      ...['1.......', '........'],
    ],
  },
  {
    bpm: 102,
    key: 60,
    swing: 0.1,
    chords: '1415141562516251',
    comping: 'x..x..x.',
    bass: 'r..f.r..',
    melody: [
      ...['3.3.5...', '6..5....', '3.3.2...', '4.......', '3.3.5...', '6..8....', '7..6.5..'],
      ...['........', '6..6.5..', '3..2....', '4..4.3..', '1.......', '6..6.5..', '7..6....'],
      ...['5..4.2..', '1.......'],
    ],
  },
  {
    bpm: 112,
    key: 67,
    swing: 0,
    chords: '1564145115642511',
    comping: 'x.x..x..',
    bass: 'r.r.f.r.',
    melody: [
      ...['3.4.5...', '4.4.2...', '6.5.4...', '3.......', '3.4.5...', '7.6.4...', '5.4.2...'],
      ...['1.......', '6...5...', '4...7...', '8.6.5...', '6.......', '4.3.2...', '4.5.7...'],
      ...['6.......', '........'],
    ],
  },
  // quiz
  {
    bpm: 118,
    key: 62,
    swing: 0,
    chords: '1564156114561561',
    comping: 'x..x..x.',
    bass: 'r.r.f.r.',
    melody: form(
      '1.3.5.3. 2.4.5... 3.5.6.5. 4...2...',
      '6.5.6.8. 7...5... 6.5.4.3. 2.......',
      '3.2.1.2. 1.......',
    ),
    drums: 'k.h.s.hh',
  },
  // quiz
  {
    bpm: 106,
    key: 65,
    swing: 0.2,
    chords: '1451145142514511',
    comping: '.x..x.x.',
    bass: 'r..r.ff.',
    melody: form(
      '5..5.6.. 5..3.... 2..2.3.. 4.......',
      '8..7.6.. 5..3.... 6..5.4.. 2...3...',
      '2..3.2.. 1.......',
    ),
    drums: 'k.hsk.s.',
  },
  // quiz
  {
    bpm: 124,
    key: 60,
    swing: 0,
    chords: '1625162544551625',
    comping: 'x.x.x.x.',
    bass: 'r.f.r.f.',
    melody: form(
      '1.1.3.4. 5...4... 3.3.4.5. 6.......',
      '8.7.6.5. 6...4... 7.6.5.4. 5.......',
      '3.4.3.2. 1.......',
    ),
    lead: 'triangle',
  },
  // puzzle
  {
    bpm: 72,
    key: 64,
    swing: 0,
    chords: '1415141564511451',
    comping: 'x.......',
    bass: 'r.......',
    melody: form(
      '3...5... 6....... 5...3... 2.......',
      '8...7... 6...5... 4...3... 2.......',
      '3...2... 1.......',
    ),
    drums: 'h...h...',
  },
  // puzzle
  {
    bpm: 80,
    key: 67,
    swing: 0.25,
    chords: '1645164523451645',
    comping: 'x...x...',
    bass: 'r...f...',
    melody: form(
      '1..2.3.. 5....... 4..3.2.. 3.......',
      '6..5.6.. 8....... 5..4.3.. 2.......',
      '2..1.2.. 1.......',
    ),
    drums: 'k...h.h.',
  },
  // puzzle
  {
    bpm: 84,
    key: 61,
    swing: 0,
    chords: '1514151466551451',
    comping: 'x..x....',
    bass: 'r...r...',
    melody: form(
      '5.3.1.3. 5....... 6.4.2.4. 6.......',
      '8.6.5.3. 4....... 7.5.4.2. 3.......',
      '5.3.2.1. 1.......',
    ),
    drums: 'h.h.h.h.',
    lead: 'triangle',
  },
  // casino
  {
    bpm: 92,
    key: 58,
    swing: 0.33,
    chords: '1625162534251625',
    comping: 'x..x..x.',
    bass: 'r.f.r.f.',
    melody: form(
      '5..6.5.3 ..2.3... 5..6.8.. ..6.5...',
      '3..5.6.. 8..6.... 5..3.2.. ..3.2...',
      '..3.2.1. 1.......',
    ),
    drums: 'k.hhs.hh',
  },
  // casino
  {
    bpm: 84,
    key: 63,
    swing: 0.35,
    chords: '2516251636252511',
    comping: '.x...x..',
    bass: 'r..fr..f',
    melody: form(
      '..5.6.8. 7..5.... ..4.5.6. 5..3....',
      '..8.7.6. 5..6.... ..5.3.2. 3.......',
      '..3.2.3. 1.......',
    ),
    drums: 'h.hsh.hs',
  },
  // casino
  {
    bpm: 104,
    key: 60,
    swing: 0.3,
    chords: '1454145112541451',
    comping: 'x.x..x..',
    bass: 'r.r.f.f.',
    melody: form(
      '1.35.3.. 6..5.... 1.35.6.. 5..3....',
      '8..6.5.. 6..5.3.. 5..3.2.. 1..2....',
      '3..2.1.. 1.......',
    ),
    drums: 'k.hhs.h.',
    lead: 'triangle',
  },
  // board
  {
    bpm: 90,
    key: 62,
    swing: 0,
    chords: '1541154145251541',
    comping: 'x...x.x.',
    bass: 'r...f...',
    melody: form(
      '3...4.5. 3...1... 2...3.4. 2.......',
      '6...5.4. 5...3... 4...3.2. 5.......',
      '3...2.2. 1.......',
    ),
    drums: 'k...s...',
  },
  // board
  {
    bpm: 78,
    key: 65,
    swing: 0.15,
    chords: '1361451136145251',
    comping: 'x....x..',
    bass: 'r..f....',
    melody: form(
      '5..4.3.. 1....... 2..3.5.. 4.......',
      '6..8.6.. 5....... 4..5.3.. 2.......',
      '5..3.2.. 1.......',
    ),
    drums: 'k..hs..h',
  },
  // mystery
  {
    bpm: 82,
    key: 57,
    swing: 0,
    chords: '1611154116541511',
    comping: 'x.....x.',
    bass: 'r.....r.',
    melody: form(
      '1...3... 2...1... 1...4... 3.......',
      '5...4... 3...1... 4...3... 2.......',
      '1...2... 1.......',
    ),
    minor: true,
    drums: 'k...h...',
  },
  // mystery
  {
    bpm: 94,
    key: 59,
    swing: 0.2,
    chords: '1141165515411651',
    comping: '..x...x.',
    bass: 'r..r..f.',
    melody: form(
      '1.2.3... ..3.2... 1.2.4... ..3.....',
      '5..4.3.. 4..3.2.. 3..2.1.. 2.......',
      '3..2.2.. 1.......',
    ),
    minor: true,
    drums: 'h.hsh.h.',
  },
  // mystery
  {
    bpm: 70,
    key: 55,
    swing: 0,
    chords: '1516141515461511',
    comping: 'x.......',
    bass: 'r...r...',
    melody: form(
      '5....... 4...3... 2....... 1.......',
      '6....... 5...4... 3....... 2.......',
      '2...2... 1.......',
    ),
    minor: true,
    drums: 'k.......',
    lead: 'triangle',
  },
  // action
  {
    bpm: 132,
    key: 64,
    swing: 0,
    chords: '1564156445561564',
    comping: 'x.x.x.x.',
    bass: 'rrrrffrr',
    melody: form(
      '1.35.35. 6.5.3... 2.45.45. 5.......',
      '8.86.86. 5.6.8... 7.75.75. 6.5.4...',
      '3.53.21. 1.......',
    ),
    drums: 'khshkhsh',
    lead: 'triangle',
  },
  // action
  {
    bpm: 126,
    key: 57,
    swing: 0,
    chords: '1674167114561671',
    comping: 'x..x..x.',
    bass: 'r.rrr.rr',
    melody: form(
      '1.1.3.1. 4.3.1... 1.1.3.5. 4.......',
      '6.6.5.3. 5.4.3... 4.4.3.1. 2.......',
      '3.1.2.1. 1.......',
    ),
    minor: true,
    drums: 'k.shkksh',
  },
  // action
  {
    bpm: 138,
    key: 62,
    swing: 0,
    chords: '1145114544551145',
    comping: 'x...x.x.',
    bass: 'r.r.rfr.',
    melody: form(
      '5.5.5.3. 5.6.5... 4.4.4.2. 3.......',
      '8.8.6.8. 6.5.3... 6.6.5.3. 4.5.....',
      '5.3.2.3. 1.......',
    ),
    drums: 'khskhksh',
  },
  // sport
  {
    bpm: 128,
    key: 65,
    swing: 0,
    chords: '1415141564151411',
    comping: 'xx.xx.x.',
    bass: 'r.f.r.f.',
    melody: form(
      '1.1.2.3. 5...5... 6.5.3.5. 4.......',
      '8...6... 5.6.5.3. 6...5... 2.3.....',
      '3.3.2.2. 1.......',
    ),
    drums: 'k.sk.ks.',
  },
  // sport
  {
    bpm: 116,
    key: 60,
    swing: 0,
    chords: '1514151425651514',
    comping: 'x.xx.x..',
    bass: 'r..rf..f',
    melody: form(
      '3.35.... 6.65.... 3.35.6.. 5.......',
      '8.86.... 5.53.... 6.65.3.. 2.......',
      '5.53.2.. 1.......',
    ),
    drums: 'k.hsk.sh',
    lead: 'triangle',
  },
  // tropical
  {
    bpm: 100,
    key: 64,
    swing: 0.12,
    chords: '1455145514552511',
    comping: '.x.x.x.x',
    bass: 'r..r..f.',
    melody: form(
      '3.5..5.6 ..5..... 4.5..3.2 ..3.....',
      '6.8..6.5 ..6..... 5.6..5.3 ..2.....',
      '3.2..2.1 ..1.....',
    ),
    drums: 'k.hhshh.',
  },
  // tropical
  {
    bpm: 108,
    key: 67,
    swing: 0.1,
    chords: '1514162516251511',
    comping: '..x..x.x',
    bass: 'r.f..rf.',
    melody: form(
      '1..3..5. ..3.2... 1..3..6. ..5.....',
      '8..6..5. ..6.5... 6..5..3. ..2.....',
      '3..2..1. ..1.....',
    ),
    drums: 'hhkhshkh',
  },
  // adventure
  {
    bpm: 96,
    key: 60,
    swing: 0,
    chords: '1564134145641541',
    comping: 'x..x....',
    bass: 'r..rf..f',
    melody: form(
      '1..3.5.. 6...5... 4..3.4.. 5.......',
      '8..6.8.. 7...5... 6..5.4.. 5.......',
      '4..3.2.. 1.......',
    ),
    drums: 'k..ks...',
    lead: 'triangle',
  },
  // adventure
  {
    bpm: 88,
    key: 62,
    swing: 0.15,
    chords: '1645145116451451',
    comping: 'x...x...',
    bass: 'r...r.f.',
    melody: form(
      '3...5..3 6....... 5...3..2 3.......',
      '8...6..5 6....... 5...4..3 2.......',
      '5...3..2 1.......',
    ),
    drums: 'k.hhs...',
  },
  // space
  {
    bpm: 98,
    key: 59,
    swing: 0,
    chords: '1161145111614511',
    comping: 'x...x...',
    bass: 'r.r.r.r.',
    melody: form(
      '1.5.3.5. 8.5.3... 1.5.4.5. 7.......',
      '8.7.6.5. 6.5.3... 5.4.3.1. 2.......',
      '5.3.2.3. 1.......',
    ),
    drums: 'k.h.k.hh',
    lead: 'triangle',
  },
  // space
  {
    bpm: 76,
    key: 66,
    swing: 0,
    chords: '1414651414651411',
    comping: 'x.......',
    bass: 'r.......',
    melody: form(
      '8...5... 6...3... 5...2... 3.......',
      '6...8... 5...6... 3...5... 2.......',
      '5...2... 1.......',
    ),
    minor: true,
    drums: 'h..h..h.',
  },
  // party
  {
    bpm: 120,
    key: 62,
    swing: 0,
    chords: '1564156114561451',
    comping: 'x.xx.x.x',
    bass: 'r.r.f.f.',
    melody: form(
      '5.5.6.5. 3...1... 4.4.5.4. 2.......',
      '8.8.7.6. 5...3... 6.6.5.4. 5.......',
      '3.3.2.2. 1.......',
    ),
    drums: 'k.shk.sh',
  },
  // party
  {
    bpm: 110,
    key: 64,
    swing: 0.15,
    chords: '1625142516251451',
    comping: '.x.x.xx.',
    bass: 'r.rf.rf.',
    melody: form(
      '3..3.5.. 6..5.... 3..3.2.. 4.......',
      '6..8.6.. 5..6.... 5..3.2.. 3.......',
      '2..3.2.. 1.......',
    ),
    drums: 'k.hsk.hs',
    lead: 'triangle',
  },
];

export type Scene = 'lobby' | 'guide' | 'game' | 'party';

/** Clima de cada tipo de jogo. */
export type Style =
  | 'quiz'
  | 'puzzle'
  | 'casino'
  | 'board'
  | 'mystery'
  | 'action'
  | 'sport'
  | 'tropical'
  | 'adventure'
  | 'space'
  | 'party';

/** Músicas dos cenários de fora do jogo, por índice em `TUNES`. */
export const SCENES: Readonly<Record<Exclude<Scene, 'game'>, readonly number[]>> = {
  lobby: [0, 1, 4],
  guide: [2, 3],
  party: [5],
};

/** Músicas dos jogos. Todas têm a camada de tensão. */
export const STYLES: Readonly<Record<Style, readonly number[]>> = {
  quiz: [6, 7, 8],
  puzzle: [9, 10, 11],
  casino: [12, 13, 14],
  board: [15, 16],
  mystery: [17, 18, 19],
  action: [20, 21, 22],
  sport: [23, 24],
  tropical: [25, 26],
  adventure: [27, 28],
  space: [29, 30],
  party: [31, 32],
};
