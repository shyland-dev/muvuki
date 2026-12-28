import type { GameId } from '@muvuki/shared';
import type { Cue } from './cues';
import { EFFECTS } from './effects';
import { MATERIALS, type Material } from './materials';
import type { Voice } from './synth';
import type { Style } from './tunes';

/** Os sons de um jogo. O que ele não troca soa como em todos: acerto e erro são sempre reconhecíveis. */
interface GameSound {
  readonly style: Style;
  /** Vinheta de abertura, em graus da escala maior. Nenhuma se repete entre os jogos. */
  readonly motif: string;
  readonly type?: OscillatorType;
  /** Material da jogada, da resposta e dos outros momentos. */
  readonly flip: Material;
  readonly answer: Material;
  readonly cues?: Partial<Record<Cue, Material>>;
}

const game = (
  style: Style,
  motif: string,
  flip: Material,
  answer: Material,
  cues: Partial<Record<Cue, Material>> = {},
  type: OscillatorType = 'triangle',
): GameSound => ({ style, motif, flip, answer, cues, type });

export const GAME_SOUNDS: Readonly<Record<GameId, GameSound>> = {
  // Perguntas
  guess: game('quiz', '1353', 'pop', 'dialing', { round: 'roll' }),
  quiz: game('quiz', '1358', 'beep', 'scan', { round: 'roll', right: 'applause' }, 'square'),
  truth: game('quiz', '5313', 'stamp', 'stamp', { round: 'murmur' }),
  odd: game('quiz', '1115', 'pop', 'pop', { round: 'boing' }),
  math: game('quiz', '1234', 'chalk', 'chalk', { round: 'pencil' }),
  colors: game('quiz', '1346', 'pop', 'drop', { round: 'sparkle' }),
  likely: game('party', '3565', 'pop', 'murmur', { round: 'hop' }),
  rather: game('party', '5135', 'coin', 'pop', { round: 'boing' }),
  house: game('quiz', '1533', 'latch', 'bell', { round: 'bell' }),
  friends: game('party', '3153', 'pencil', 'murmur', { round: 'shimmer' }),
  tune: game('quiz', '1562', 'thread', 'latch', { turn: 'scan', round: 'shimmer' }),
  // Palavras
  word: game('puzzle', '1535', 'key', 'key', { round: 'thread' }),
  groups: game('puzzle', '1361', 'key', 'pop', { round: 'shuffle' }),
  letters: game('quiz', '1212', 'key', 'key', { foul: 'alarm' }),
  hangman: game('mystery', '6315', 'pencil', 'chalk', { round: 'creak' }),
  stop: game('party', '5511', 'pencil', 'pencil', { turn: 'whistle', round: 'roll' }),
  taboo: game('party', '1551', 'whoosh', 'murmur', { go: 'bell', wrong: 'alarm' }),
  spies: game('mystery', '6536', 'stamp', 'key', { vote: 'dialing', round: 'spook' }),
  bluff: game('mystery', '6161', 'pencil', 'murmur', { round: 'spook' }),
  quips: game('party', '1635', 'pencil', 'boing', { right: 'applause' }),
  tales: game('mystery', '1465', 'shuffle', 'card', { round: 'shimmer', right: 'sparkle' }),
  impostor: game('mystery', '6352', 'spook', 'murmur', { turn: 'murmur', round: 'spook' }),
  whoami: game('party', '3135', 'whoosh', 'murmur', { go: 'boing' }),
  mimic: game('party', '1355', 'whoosh', 'clap', { go: 'clap', right: 'applause' }),
  // Desenho
  draw: game('party', '3516', 'pencil', 'pop', { round: 'pencil', right: 'sparkle' }),
  telephone: game('party', '5353', 'pencil', 'dialing', { round: 'dialing', turn: 'dialing' }),
  shirts: game('party', '1536', 'pencil', 'thread', { round: 'thread', right: 'applause' }),
  // Reflexos e memória
  reflex: game('action', '1881', 'laser', 'laser', { foul: 'alarm', round: 'beep' }, 'square'),
  taps: game('action', '1515', 'drum', 'drum', { go: 'whistle', round: 'roll' }),
  memory: game('puzzle', '3531', 'card', 'card', { wrong: 'shuffle', right: 'sparkle' }),
  sequence: game('space', '1357', 'beep', 'scan', { go: 'scan', round: 'shimmer' }, 'square'),
  silent: game('mystery', '1531', 'card', 'card', { round: 'shimmer', right: 'glass' }, 'sine'),
  slap: game('casino', '1155', 'card', 'clap', { right: 'slam', foul: 'boing' }),
  donkey: game('casino', '5411', 'card', 'slam', { boom: 'slam', wrong: 'hee' }),
  cups: game('party', '2512', 'whoosh', 'wood', { turn: 'pebbles', go: 'roll' }),
  statue: game('action', '1161', 'gong', 'step', { go: 'step', hurry: 'creak', foul: 'laser' }),
  chairs: game('party', '1313', 'creak', 'creak', { hurry: 'whistle', foul: 'thud' }),
  // Todos juntos
  boss: game('action', '1616', 'laser', 'metal', {
    hurry: 'alarm',
    wrong: 'growl',
    round: 'growl',
  }),
  bomb: game('action', '6666', 'fuse', 'fuse', { turn: 'fuse', right: 'latch' }, 'square'),
  defuse: game('action', '6565', 'latch', 'latch', { turn: 'scan', wrong: 'alarm' }, 'square'),
  escape: game('mystery', '6463', 'latch', 'latch', { right: 'creak', wrong: 'metal' }),
  ship: game('space', '1585', 'scan', 'beep', { right: 'laser', wrong: 'alarm' }, 'square'),
  maze: game('adventure', '1514', 'step', 'step', { right: 'sparkle' }),
  treasure: game('adventure', '1354', 'dig', 'dig', { vote: 'pop', wrong: 'dig', right: 'coin' }),
  cave: game('adventure', '6136', 'step', 'step', { boom: 'growl', right: 'coin', round: 'dig' }),
  bridge: game('adventure', '5631', 'glass', 'step', { wrong: 'shatter', round: 'glass' }),
  // Times
  duel: game('action', '1551358', 'metal', 'metal', { vote: 'chip', round: 'gong' }),
  tug: game('sport', '1561', 'creak', 'step', { round: 'whistle' }, 'sawtooth'),
  conquest: game('adventure', '1565', 'stamp', 'stamp', { round: 'roll' }, 'sawtooth'),
  // Tabuleiros
  four: game('board', '1351', 'chip', 'chip'),
  ultimate: game('board', '1513', 'chalk', 'chalk'),
  chess: game('board', '1568', 'wood', 'wood', { right: 'bell' }, 'sine'),
  checkers: game('board', '1311', 'wood', 'wood'),
  reversi: game('board', '1331', 'stone', 'stone'),
  mancala: game('tropical', '1356', 'pebbles', 'pebbles'),
  mill: game('board', '1424', 'stone', 'wood'),
  dots: game('board', '1221', 'pencil', 'pencil', { right: 'stamp' }),
  pegs: game('board', '5432', 'wood', 'pebbles'),
  ludo: game('tropical', '1231', 'dice', 'hop', { boom: 'boing' }),
  domino: game('tropical', '1526', 'stone', 'stone', { foul: 'thud', right: 'slam' }),
  race: game('sport', '1123', 'engine', 'engine', { go: 'engine', turn: 'card' }),
  sumo: game('sport', '1441', 'thud', 'stamp', { go: 'thud', turn: 'gong', round: 'gong' }),
  fleet: game('adventure', '5151', 'splash', 'scan', { wrong: 'splash', round: 'bell' }),
  tycoon: game('casino', '1563', 'cash', 'coin', { go: 'dice', turn: 'cash' }),
  auction: game('casino', '3651', 'gavel', 'coin', { right: 'gavel', round: 'gavel' }),
  detective: game('mystery', '6213', 'step', 'shutter', { go: 'step', wrong: 'spook' }),
  snakes: game('action', '1555', 'hiss', 'hiss', { go: 'hiss', foul: 'thud' }),
  mines: game('puzzle', '6126', 'dig', 'dig', { right: 'latch', boom: 'shatter' }),
  // Quebra-cabeças
  queens: game('puzzle', '1518', 'pop', 'sparkle'),
  suns: game('puzzle', '3581', 'shimmer', 'sparkle', {}, 'sine'),
  sudoku: game('puzzle', '1246', 'pencil', 'pencil'),
  slide: game('puzzle', '1324', 'wood', 'wood'),
  pipes: game('puzzle', '1364', 'metal', 'splash', { right: 'pour' }),
  flasks: game('puzzle', '1368', 'pour', 'drop', { right: 'glass', round: 'pour' }, 'sine'),
  code: game('mystery', '1558', 'latch', 'scan', { right: 'latch' }, 'square'),
  path: game('puzzle', '1235', 'hop', 'hop'),
  // Dados e sorte
  greed: game('casino', '5653', 'dice', 'dice', { wrong: 'thud' }),
  yacht: game('casino', '1546', 'dice', 'pencil'),
  liar: game('casino', '6343', 'dice', 'murmur', { round: 'dice' }),
  sticks: game('tropical', '1321', 'wood', 'murmur', { round: 'roll' }),
  bingo: game('party', '5315', 'pebbles', 'bell', { right: 'bell' }),
  unique: game('quiz', '1723', 'pop', 'pop', { round: 'bell' }),
  rps: game('action', '1553', 'clap', 'whoosh', { round: 'roll' }, 'sawtooth'),
  // Esportes
  golf: game('sport', '1516', 'putt', 'putt', { go: 'putt', right: 'applause' }, 'sine'),
  penalty: game('sport', '1451', 'kick', 'step', { round: 'whistle', right: 'applause' }),
  darts: game('sport', '3323', 'thud', 'thud', { right: 'applause' }),
  bowling: game('sport', '1521', 'pins', 'pins', { right: 'applause' }),
  // Baralho
  lastcard: game('casino', '1525', 'card', 'card', { hurry: 'bell', foul: 'shuffle' }),
  blackjack: game('casino', '3215', 'card', 'chip', { round: 'shuffle' }),
  sevenhalf: game('casino', '3175', 'card', 'coin', { round: 'shuffle' }),
  truco: game('tropical', '1528', 'slam', 'card', { boom: 'slam', round: 'strum' }),
  poker: game('casino', '6135', 'card', 'chip', { boom: 'cash', round: 'shuffle' }, 'sine'),
  president: game('casino', '1153', 'card', 'pop', { round: 'shuffle', right: 'applause' }),
  briscola: game('tropical', '1523', 'card', 'card', { round: 'strum' }, 'sine'),
  escopa: game('tropical', '5365', 'whoosh', 'card', { round: 'strum' }),
  hearts: game('casino', '3561', 'card', 'drum', { round: 'shuffle' }, 'sine'),
  bids: game('casino', '1254', 'card', 'chip', { round: 'shuffle' }),
  trumps: game('adventure', '1315', 'card', 'pop', { right: 'growl', round: 'shuffle' }),
  cheat: game('mystery', '6316', 'card', 'murmur', { boom: 'gong', round: 'shuffle' }),
  oldmaid: game('party', '3263', 'card', 'sparkle', { round: 'meow' }),
  rummy: game('casino', '5321', 'card', 'card', { round: 'shuffle', right: 'sparkle' }),
};

const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12];
/** Acerto e erro continuam por baixo do som do jogo, para ninguém ter de aprender cada um. */
const LAYERED: readonly Cue[] = ['right', 'wrong'];

/** A vinheta do jogo, tocada no começo dele. */
function opening({ motif, type = 'triangle', style }: GameSound): Voice[] {
  const gap = 0.8 / motif.length;
  // Os jogos de mistério abrem mais graves.
  const key = style === 'mystery' ? 57 : 64;
  return [...motif].flatMap((digit, index) => {
    const note = key + MAJOR[Number(digit) - 1]!;
    const isLast = index === motif.length - 1;
    // Onda com muitos harmônicos soa mais alta.
    const volume = type === 'square' || type === 'sawtooth' ? 0.09 : 0.24;
    const voice: Voice = { note, at: index * gap, seconds: isLast ? 1 : 0.35, volume, type };
    return isLast ? [voice, { ...voice, note: note + 12, volume: volume / 2 }] : [voice];
  });
}

/** O som de um acontecimento no jogo que está na tela. */
export function voicesFor(cue: Cue, id: GameId | null): readonly Voice[] {
  if (!id) return EFFECTS[cue];
  const sound = GAME_SOUNDS[id];
  if (cue === 'start') return opening(sound);
  const material =
    sound.cues?.[cue] ?? (cue === 'flip' || cue === 'answer' ? sound[cue] : undefined);
  if (!material) return EFFECTS[cue];
  return LAYERED.includes(cue) ? [...EFFECTS[cue], ...MATERIALS[material]] : MATERIALS[material];
}
