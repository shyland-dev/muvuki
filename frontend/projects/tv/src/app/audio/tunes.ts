/** Uma música em dados: 16 compassos de 8 colcheias, em tom maior. */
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
}

export const BARS = 16;
export const STEPS = 8;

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
];

export type Scene = 'lobby' | 'guide' | 'game' | 'party';

/** Músicas de cada cenário, por índice em `TUNES`. As do jogo têm a camada de tensão. */
export const SCENES: Readonly<Record<Scene, readonly number[]>> = {
  lobby: [0, 1],
  guide: [2],
  game: [3, 4],
  party: [5],
};
