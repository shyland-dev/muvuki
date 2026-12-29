import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type {
  DominoTile,
  RaceCell,
  Sea,
  Avatar,
  ColorCard,
  GameId,
  Hand,
  MancalaBoard,
  MillBoard,
  PenaltyResult,
  Stroke,
  SuitCard,
  SunSign,
  TableBoard,
  TableView,
  UltimateBoard,
  WordMark,
} from '@muvuki/shared';
import { MINES, OLD_MAID } from '@muvuki/shared';
import { Arrow } from './arrow';
import { CodeRow } from './boards/code-row';
import { PathBoard } from './boards/path-board';
import { FlasksBoard } from './boards/flasks-board';
import { PipesBoard } from './boards/pipes-board';
import { SlideBoard } from './boards/slide-board';
import { SudokuBoard } from './boards/sudoku-board';
import { QueensBoard } from './boards/queens-board';
import { SunsBoard } from './boards/suns-board';
import { BombIcon } from './bomb-icon';
import { BossFace } from './boss-face';
import { ColorCardFace, Ink, SuitCardFace } from './cards';
import { Drawing } from './drawing';
import { Domino } from './domino-tile';
import { Chest } from './chest';
import { BingoCard } from './bingo-card';
import { BowlingPins } from './bowling-pins';
import { Dartboard } from './dartboard';
import { Die } from './die';
import { Chair } from './chairs-room';
import { Cup } from './cups-table';
import { AnimalCard } from './animal-card';
import { Doll } from './statue-track';
import { Gallows } from './gallows';
import { MinesBoard } from './mines-board';
import { SnakesArena } from './snakes-arena';
import { MillBoardView } from './mill-board';
import { Goal } from './goal';
import { PegsBoard } from './pegs-board';
import { MancalaBoardView } from './mancala-board';
import { StickHand } from './stick-hand';
import { Glyph } from './glyph';
import { UltimateBoardView } from './ultimate-board';
import { Shirt } from './shirt';
import { TableBoardView } from './table-board';
import { TaleCard } from './tale-card';
import { TerrainIcon } from './terrain-icon';
import { RaceMark } from './race-mark';
import { SeaMap } from './sea-map';
import { HandIcon } from './hand-icon';
import { Rope } from './rope';
import { I18n } from './i18n/i18n';

/** Um desenho do guia, montado com as peças dos próprios jogos e sem texto a traduzir. */
export type Art =
  | { readonly text: string }
  /** Jogadores com um balão cada. `best`: quem se deu bem. */
  | { readonly bubbles: readonly string[]; readonly best?: number }
  | { readonly options: readonly string[]; readonly right?: number }
  | { readonly suits: readonly (SuitCard | null)[] }
  | { readonly cards: readonly ColorCard[] }
  | { readonly inks: readonly number[] }
  | { readonly letters: string; readonly marks: readonly (WordMark | null)[] }
  | { readonly screen: 'wait' | 'go' }
  /** Nome de uma cor pintado com outra. */
  | { readonly word: number; readonly ink: number }
  | { readonly inkOptions: number }
  /** Cartas da Memória. Nula: virada para baixo. */
  | { readonly faces: readonly (Avatar | null)[] }
  | { readonly shirt: string }
  /** Cartas do Mil Histórias. `best`: a de quem contou. */
  | { readonly tales: readonly number[]; readonly best?: number }
  | { readonly bomb: true }
  | { readonly boss: true }
  /** Posição do nó, de -100 a 100. */
  | { readonly rope: number }
  | { readonly symbols: readonly number[] }
  /**
   * Um pedaço de tabuleiro, uma letra por casa: `f` raposa, `p` panda, `g` sapo, `0` a `3` ficha da cor,
   * `P` e `L` casa de cada time, `*` estrela, `+` e `-` casas da corrida, `#` parede, `E` saída, `x` caminho,
   * `X` e `$` marcas, `.` casa vazia e espaço para nada.
   */
  | { readonly grid: readonly string[] }
  | { readonly arrows: readonly number[] }
  | { readonly ultimate: UltimateBoard }
  | { readonly table: TableBoard; readonly game: TableView['id'] }
  | { readonly chest: 'open' | 'closed' }
  | { readonly terrains: readonly number[] }
  | { readonly dominoes: readonly DominoTile[] }
  | { readonly mancala: MancalaBoard }
  | { readonly mill: MillBoard }
  | { readonly bingo: readonly number[]; readonly line: readonly number[] }
  /** Erros na Forca. */
  | { readonly gallows: number }
  | { readonly darts: readonly (readonly [number, number])[] }
  /** Pinos caídos no Boliche. */
  | { readonly pins: readonly number[] }
  | { readonly pegs: readonly number[] }
  | {
      readonly goal: {
        readonly kick: number;
        readonly dive: number;
        readonly result: PenaltyResult;
      };
    }
  /** Dados. Zero: escondido. `lit`: os que contam. */
  | { readonly dice: readonly number[]; readonly lit?: readonly number[] }
  /** Mãos da Porrinha. Nula: fechada. */
  | { readonly sticks: readonly (number | null)[] }
  | { readonly marks: readonly RaceCell[]; readonly race: true }
  | { readonly sea: Sea }
  | { readonly hands: readonly Hand[] }
  /** Ponto do Sintonia, de 0 a 100. */
  | { readonly point: number }
  | { readonly drawing: readonly Stroke[] }
  /** Um pedaço das Rainhas: a região e as casas com rainha. */
  | {
      readonly regions: readonly number[];
      readonly queens: readonly number[];
      readonly wrong?: readonly number[];
    }
  /** Um pedaço do Sol e Lua: 0 vazia, 1 sol e 2 lua. */
  | {
      readonly sky: readonly number[];
      readonly signs?: readonly SunSign[];
      readonly wrong?: readonly number[];
    }
  /** Um bloco do Sudoku. */
  | { readonly digits: readonly number[]; readonly wrong?: readonly number[] }
  | { readonly slide: readonly number[] }
  | { readonly pipes: readonly number[] }
  | { readonly flasks: readonly number[]; readonly from?: number }
  /** Lugares com ou sem cadeira. */
  | { readonly chairs: readonly boolean[] }
  /** A boneca da Batatinha Frita, olhando ou de costas. */
  | { readonly doll: boolean }
  | { readonly cups: number; readonly ball?: number }
  /** Cartas do Trunfo Animal, só com uma linha. */
  | { readonly animals: readonly number[]; readonly stat?: number }
  /** Um pedaço de 3 por 3 do Campo Minado: `.` fechada, um número ou `*` mina achada. */
  | { readonly field: string }
  /** Dois quadrados de Pontinhos lado a lado, com as linhas feitas. `owner`: de quem é o primeiro. */
  | { readonly dots: readonly number[]; readonly owner?: number }
  /** Cobras em uma arena de 8 por 5. */
  | { readonly snakes: readonly (readonly number[])[] }
  | { readonly code: readonly number[]; readonly exact?: number; readonly near?: number }
  /** Um pedaço do Um Traço Só. */
  | {
      readonly route: readonly number[];
      readonly numbers: readonly number[];
      readonly side: number;
    };

/** Um tabuleiro de Mancala: as sete casas de baixo e as sete de cima, na ordem do jogo. */
export const mancalaArt = (cells: readonly number[], last: number | null = null): Art => ({
  mancala: {
    players: ['', ''],
    cells,
    turn: 0,
    moves: 0,
    remainingMs: 0,
    result: null,
    line: [],
    last,
    again: false,
    captured: 0,
  },
});
/** Um tabuleiro de Trilha, uma letra por casa: `0` e `1` peças, `.` vazia. */
export const millArt = (cells: string, line: readonly number[] = []): Art => ({
  mill: {
    players: ['', ''],
    cells: [...cells].map((cell) => '.01'.indexOf(cell)),
    turn: 0,
    moves: 0,
    remainingMs: 0,
    result: null,
    line,
    mode: 'move',
    steps: [],
    hands: [0, 0],
    last: null,
  },
});
export const BINGO_ART: Art = {
  bingo: [3, 17, 33, 48, 61, 6, 20, 38, 50, 66, 9, 22, 0, 53, 70, 11, 27, 41, 57, 73, 14, 30, 45, 60, 75], // prettier-ignore
  line: [10, 11, 12, 13, 14],
};
const suit = (rank: number, suit: number): SuitCard => ({ rank, suit });
const card = (value: ColorCard['value'], color: number | null, id = 0): ColorCard => ({
  id,
  value,
  color,
});
export const FISH: readonly Stroke[] = [
  {
    color: 2,
    wide: true,
    points: [
      250, 350, 330, 240, 460, 200, 590, 240, 680, 350, 590, 460, 460, 500, 330, 460, 250, 350,
    ],
  },
  { color: 2, wide: true, points: [680, 350, 830, 230, 830, 470, 680, 350] },
  { color: 0, wide: true, points: [380, 310] },
];
/** Um pedaço de tabuleiro. Letras: as peças do Xadrez em inglês (`PNBRQK`), `O` pedra ou `D` dama. Minúsculas: do rival. */
export function tableArt(
  game: TableView['id'],
  rows: readonly string[],
  last: TableBoard['last'] = null,
  alert = false,
): Art {
  const kinds = game === 'chess' ? 'PNBRQKpnbrqk' : 'OoDd';
  return {
    game,
    table: {
      players: ['', ''],
      cells: [...rows.join('')].map((piece) => kinds.indexOf(piece) + 1),
      turn: 0,
      moves: 0,
      remainingMs: 0,
      result: null,
      line: [],
      legal: [],
      last,
      alert,
      totals: [0, 0],
      state: [],
    },
  };
}
const RACE: Art = { bubbles: ['+100', '+150', '+125'], best: 1 };

const REGIONS = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 2, 3, 2, 3, 3, 3];

export const ART: Record<GameId, readonly [Art, Art, Art]> = {
  stop: [
    { text: 'A' },
    { bubbles: ['STOP!', '...', '...'], best: 0 },
    { bubbles: ['+60', '+20', '+20'], best: 0 },
  ],
  quips: [
    { bubbles: ['...', '...', '...'] },
    { options: ['A', 'B', 'C', 'D'], right: 2 },
    { bubbles: ['+50', '+200', '0'], best: 1 },
  ],
  groups: [
    { inks: [0, 1, 2, 3] },
    { inks: [2, 2, 2, 2] },
    { bubbles: ['+160', '+210', '+80'], best: 1 },
  ],
  queens: [
    { regions: REGIONS, queens: [] },
    { regions: REGIONS, queens: [1, 7, 8, 14] },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  mimic: [
    { bubbles: ['...', '?', '?'], best: 0 },
    { bubbles: ['×', '!'], best: 1 },
    { bubbles: ['+30', '+30'], best: 0 },
  ],
  whoami: [
    { bubbles: ['?', '!', '!'], best: 0 },
    { bubbles: ['?', '...'], best: 0 },
    { bubbles: ['+30', '+30'], best: 0 },
  ],
  suns: [
    { sky: [1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1] },
    {
      sky: [1, 1, 2, 0],
      signs: [
        { cell: 0, isRight: true, isEqual: true },
        { cell: 0, isRight: false, isEqual: false },
      ],
    },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  sudoku: [
    { digits: [1, 2, 3, 4, 0, 6] },
    { digits: [1, 2, 3, 4, 5, 6] },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  slide: [
    { slide: [1, 2, 3, 4, 0, 6, 7, 5, 8] },
    { slide: [1, 2, 3, 4, 5, 6, 7, 0, 8] },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  pipes: [
    { pipes: [2, 12, 4, 2, 15, 9, 1, 3, 8] },
    { pipes: [2, 12, 4, 2, 15, 9, 2, 11, 8] },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  flasks: [
    { flasks: [1, 2, 2, 0, 4, 1, 4, 0, 2, 2, 0, 0] },
    { flasks: [1, 2, 2, 0, 4, 1, 4, 0, 2, 2, 0, 0], from: 0 },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  code: [
    { code: [0, 3, 3, 5] },
    { code: [0, 1, 5, 2], exact: 1, near: 1 },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  path: [
    { side: 3, numbers: [0, 4, 6], route: [0, 1, 2, 5, 4] },
    { side: 3, numbers: [0, 4, 6], route: [0, 1, 2, 5, 8, 7, 4, 3, 6] },
    { bubbles: ['+125', '+150', '0'], best: 1 },
  ],
  telephone: [
    { bubbles: ['...', '...', '...'] },
    { drawing: FISH },
    { bubbles: ['+50', '+100', '0'], best: 1 },
  ],
  taboo: [
    { bubbles: ['...', '?', '?'], best: 0 },
    { bubbles: ['×', '!'], best: 1 },
    { bubbles: ['+30', '+30'], best: 0 },
  ],
  defuse: [{ bomb: true }, { symbols: [3, 5, 7] }, { bubbles: ['?', '!', '...'], best: 1 }],
  tune: [
    { point: 70 },
    { bubbles: ['?', '...', '?'], best: 1 },
    { bubbles: ['+100', '+100', '+125'], best: 2 },
  ],
  house: [
    { bubbles: ['?', '...', '...'], best: 0 },
    { options: ['A', 'B', 'C', 'D'], right: 2 },
    RACE,
  ],
  escape: [
    { symbols: [0, 3, 6] },
    { bubbles: ['4', '+3', '−2'] },
    { options: ['4', '7', '5', '9'], right: 1 },
  ],
  duel: [
    { options: ['54', '56', '63', '58'], right: 1 },
    { bubbles: ['3', '×', '5'], best: 2 },
    { bubbles: ['+100', '+50', '0'], best: 0 },
  ],
  cave: [
    { chest: 'closed' },
    { bubbles: ['+7', '+7', '+7'] },
    { bubbles: ['+60', '0', '0'], best: 0 },
  ],
  bridge: [
    { grid: ['f...', 'p...'] },
    { grid: ['.f.X', '..p.'] },
    { bubbles: ['+100', '+75', '+50'], best: 0 },
  ],
  chairs: [
    { bubbles: ['♪', '♫', '♪'] },
    { chairs: [true, false, true] },
    { bubbles: ['+50', '+100', '0'], best: 1 },
  ],
  statue: [{ screen: 'go' }, { doll: true }, { bubbles: ['+100', '+75', '+50'], best: 0 }],
  cups: [{ cups: 3, ball: 1 }, { cups: 3 }, { bubbles: ['+150', '+125', '0'], best: 0 }],
  slap: [
    { text: 'A 2 3 4' },
    { suits: [{ rank: 4, suit: 1 }] },
    { bubbles: ['+30', '+20', '-10'], best: 0 },
  ],
  snakes: [
    { snakes: [[24, 28]] },
    {
      snakes: [
        [24, 28, 12],
        [3, 1, 17],
      ],
    },
    { bubbles: ['+50', '+100', '0'], best: 1 },
  ],
  greed: [
    { dice: [1, 5, 3], lit: [0, 1] },
    { dice: [4, 4, 4], lit: [0, 1, 2] },
    { dice: [2, 3, 6] },
  ],
  letters: [
    { text: 'A B C' },
    { letters: 'BOLA', marks: [2, null, null, null] },
    { bubbles: ['+50', '+100', '0'], best: 1 },
  ],
  unique: [
    { options: ['4', '5', '6', '7'], right: 2 },
    { bubbles: ['7', '7', '6'], best: 2 },
    { bubbles: ['0', '0', '+110'], best: 2 },
  ],
  rps: [{ hands: [0, 1, 2] }, { hands: [1, 0] }, { bubbles: ['1', '2', '4'], best: 2 }],
  spies: [{ inks: [0, 0, 3, 1] }, { bubbles: ['?', '!', '!'], best: 0 }, { inks: [0, 0, 0, 0] }],
  ship: [
    { options: ['1', '2', '3', '4'], right: 2 },
    { bubbles: ['!', '!', '!'] },
    { symbols: [7, 4, 7] },
  ],
  domino: [
    {
      dominoes: [
        { a: 3, b: 5 },
        { a: 5, b: 1 },
      ],
    },
    { bubbles: ['+1', '+2', '+3'] },
    { bubbles: ['1', '0', '4'], best: 1 },
  ],
  race: [
    { options: ['1', '2', '3', '4', '5', '6'], right: 4 },
    { bubbles: ['5', '5', '4'], best: 2 },
    { race: true, marks: ['boost', 'trap', 'star', 'swap'] },
  ],
  sumo: [
    { arrows: [0, 1, 1] },
    { faces: ['frog', 'panda'] },
    { bubbles: ['1', '2', '3'], best: 0 },
  ],
  fleet: [
    {
      sea: {
        shots: [],
        ships: [
          { cells: [9, 10, 11], sunk: false },
          { cells: [22, 30], sunk: false },
        ],
        left: 2,
      },
    },
    {
      sea: {
        shots: [
          { cell: 12, hit: false },
          { cell: 19, hit: true },
        ],
        ships: [],
        left: 2,
      },
    },
    {
      sea: {
        shots: [
          { cell: 19, hit: true },
          { cell: 20, hit: true },
        ],
        ships: [{ cells: [19, 20], sunk: true }],
        left: 0,
      },
    },
  ],
  tycoon: [
    { options: ['2', '5'], right: 1 },
    { bubbles: ['80', '-32', '+32'] },
    { bubbles: ['410', '375', '520'], best: 2 },
  ],
  auction: [{ chest: 'closed' }, { bubbles: ['40', '40', '25'], best: 2 }, { chest: 'open' }],
  detective: [
    { faces: ['fox', null, 'frog'] },
    { bubbles: ['?', '!', '?'], best: 1 },
    { options: ['?', '?', '?'], right: 1 },
  ],
  treasure: [{ terrains: [0, 1, 2, 3] }, { symbols: [3, 5, 4] }, { chest: 'open' }],
  maze: [{ arrows: [3, 0, 2, 1] }, { symbols: [3, 3, 3] }, { arrows: [1, 2] }],
  silent: [
    { bubbles: ['12', '47', '30'] },
    { bubbles: ['12', '...', '...'], best: 0 },
    { symbols: [4, 4, 4] },
  ],
  ultimate: [
    { ultimate: superBoard({ 4: 'X.O.X....', 8: 'O........' }, '', 4) },
    { ultimate: superBoard({ 4: '..X......' }, '', 2, 38) },
    { ultimate: superBoard({}, 'XXXO..O..', null) },
  ],
  four: [
    { inks: [0, 3, 0, 3] },
    { inks: [3, 3, 3, 3] },
    { bubbles: ['0', '+100', '+50'], best: 1 },
  ],
  mines: [
    { field: '.1..11.10' },
    { field: '.1..*1.10' },
    { bubbles: ['+30', '+50', '+20'], best: 1 },
  ],
  dots: [{ dots: [0, 4] }, { dots: [0, 2, 4, 5], owner: 1 }, { bubbles: ['+90', '+140'], best: 1 }],
  chess: [
    tableArt('chess', ['.k..', '....', '.P..', '.K..']),
    tableArt('chess', ['k...', '.Q..', '..K.', '....'], [13, 5], true),
    { bubbles: ['0', '+100', '+50'], best: 1 },
  ],
  checkers: [
    tableArt('checkers', ['.o.o', '....', '....', 'O.O.']),
    tableArt('checkers', ['....', '..o.', '.O..', '....']),
    tableArt('checkers', ['.D..', '....', '....', '....']),
  ],
  reversi: [
    tableArt('reversi', ['....', '.Oo.', '.oO.', '....']),
    tableArt('reversi', ['....', 'OOOO', '.oO.', '....'], [7, 7]),
    { bubbles: ['40', '24'], best: 0 },
  ],
  conquest: [{ options: ['54', '56', '63', '58'], right: 1 }, { rope: 0 }, { symbols: [3] }],
  tug: [{ rope: 0 }, { options: ['54', '56', '63', '58'], right: 1 }, { rope: -80 }],
  boss: [{ boss: true }, { options: ['54', '56', '63', '58'], right: 1 }, { inkOptions: 0 }],
  guess: [
    { text: '?' },
    { bubbles: ['120', '200', '350'] },
    { bubbles: ['+30', '+145', '0'], best: 1 },
  ],
  quiz: [{ options: ['A', 'B', 'C', 'D'] }, { options: ['A', 'B', 'C', 'D'], right: 2 }, RACE],
  lastcard: [
    { cards: [card('5', 0), card('5', 1), card('8', 1)] },
    { cards: [card('skip', 2), card('reverse', 3), card('draw2', 0), card('wild4', null)] },
    { bubbles: ['3', '0', '5'], best: 1 },
  ],
  golf: [
    { arrows: [3, 0, 1] },
    { bubbles: ['1', '2', '3'], best: 0 },
    { bubbles: ['+150', '+120', '+90'], best: 0 },
  ],
  truco: [
    { suits: [suit(3, 1), suit(2, 0), suit(14, 3)] },
    { suits: [suit(7, 2), suit(7, 1), suit(7, 0)] },
    { bubbles: ['1', '3', '6', '9', '12'], best: 4 },
  ],
  donkey: [
    { suits: [suit(9, 0), suit(9, 1), suit(9, 2), suit(4, 3)] },
    { hands: [1, 1, 1] },
    { letters: 'BUR', marks: [2, 2, 2] },
  ],
  bingo: [
    { bubbles: ['B7', 'N38', 'O70'] },
    BINGO_ART,
    { bubbles: ['+100', '+70', '+50'], best: 0 },
  ],
  hangman: [
    { letters: 'GAT', marks: [2, 2, 2] },
    { gallows: 6 },
    { bubbles: ['+120', '+90'], best: 0 },
  ],
  mill: [
    millArt('000....1.1....0.....1...', [0, 1, 2]),
    millArt('000....1.......0....1...', [0, 1, 2]),
    { bubbles: ['6', '2'], best: 0 },
  ],
  darts: [{ darts: [[8, 20]] }, { darts: [[0, -59], [3, 2], [30, 60]] }, { bubbles: ['140', '85'], best: 0 }], // prettier-ignore
  bowling: [{ pins: [] }, { pins: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, { bubbles: ['X', '7 /', '8 1'], best: 0 }], // prettier-ignore
  pegs: [{ pegs: [10, 17, 22, 23, 24, 25, 26, 31, 38] }, { pegs: [10, 24, 26] }, { pegs: [24] }],
  hearts: [
    { suits: [suit(5, 2), suit(12, 2), suit(9, 2)] },
    { suits: [suit(14, 1), suit(4, 1), suit(12, 0)] },
    { bubbles: ['0', '3', '8'], best: 0 },
  ],
  bids: [
    { bubbles: ['2', '0', '1'] },
    { suits: [suit(5, 2), suit(13, 2), suit(3, 1)] },
    { bubbles: ['+120', '+30', '0'], best: 0 },
  ],
  sevenhalf: [
    { suits: [null, suit(3, 1)] },
    { suits: [suit(14, 0), suit(12, 1)] },
    { bubbles: ['7½', '6', '9'], best: 0 },
  ],
  trumps: [{ animals: [3] }, { animals: [0, 37] }, { bubbles: ['320', '110', '40'], best: 0 }],
  escopa: [
    { suits: [suit(7, 3), suit(5, 1), suit(3, 0)] },
    { suits: [suit(11, 0), suit(12, 1), suit(13, 2)] },
    { bubbles: ['5', '3'], best: 0 },
  ],
  cheat: [
    { suits: [null, null] },
    { suits: [suit(7, 0), suit(4, 1)] },
    { bubbles: ['0', '4', '9'], best: 0 },
  ],
  oldmaid: [{ suits: [null, null, null] }, { suits: [suit(9, 0), suit(9, 1)] }, { suits: [OLD_MAID] }], // prettier-ignore
  rummy: [
    { suits: [null, suit(8, 3)] },
    { suits: [suit(7, 0), suit(7, 1), suit(7, 2)] },
    { suits: [suit(4, 3), suit(5, 3), suit(6, 3)] },
  ],
  briscola: [
    { suits: [suit(14, 3), suit(4, 0), suit(12, 1)] },
    { suits: [suit(14, 0), suit(2, 3)] },
    { bubbles: ['74', '46'], best: 0 },
  ],
  ludo: [{ dice: [6] }, { grid: ['0..1...*'] }, { bubbles: ['1º', '2º', '3º'], best: 0 }],
  mancala: [
    mancalaArt([4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0], 6),
    mancalaArt([0, 1, 0, 3, 2, 0, 9, 2, 1, 4, 0, 5, 1, 8], 1),
    { bubbles: ['26', '22'], best: 0 },
  ],
  penalty: [
    { goal: { kick: 3, dive: 2, result: 'goal' } },
    { goal: { kick: 5, dive: 2, result: 'saved' } },
    { goal: { kick: 0, dive: 1, result: 'missed' } },
  ],
  president: [
    { suits: [suit(3, 0), suit(9, 1), suit(13, 2), suit(14, 0), suit(2, 1)] },
    { suits: [suit(8, 0), suit(8, 1)] },
    { bubbles: ['1º', '2º', '3º'], best: 0 },
  ],
  yacht: [
    { dice: [5, 2, 5, 5, 1] },
    { dice: [5, 5, 5, 3, 3], lit: [0, 1, 2, 3, 4] },
    { bubbles: ['85', '60', '110'], best: 2 },
  ],
  liar: [
    { dice: [0, 0, 0, 0, 0] },
    { bubbles: ['4×', '5×', '6×'] },
    { dice: [1, 4, 4, 2, 6], lit: [0, 1, 2] },
  ],
  sticks: [{ sticks: [0, 1, 3] }, { bubbles: ['4', '7', '5'] }, { sticks: [2, 0, 3] }],
  poker: [
    { suits: [suit(14, 0), suit(14, 1)] },
    { suits: [suit(14, 2), suit(9, 3), suit(9, 0), suit(4, 1), null] },
    { bubbles: ['1200', '800', '1000'], best: 0 },
  ],
  blackjack: [
    { suits: [suit(14, 1), suit(13, 0)] },
    { suits: [suit(9, 2), suit(5, 3), suit(6, 0)] },
    { suits: [suit(10, 0), null] },
  ],
  word: [
    { letters: 'PIANO', marks: [null, null, null, null, null] },
    { letters: 'PIANO', marks: [2, 1, 0, 0, 1] },
    { bubbles: ['5', '3', '6'], best: 1 },
  ],
  reflex: [
    { screen: 'wait' },
    { screen: 'go' },
    { bubbles: ['310 ms', '190 ms', '260 ms'], best: 1 },
  ],
  sequence: [
    { inks: [0, 3, 1] },
    { inks: [0, 3, 1, 2] },
    { bubbles: ['+30', 'X', '+55'], best: 2 },
  ],
  math: [{ text: '7 × 8' }, { options: ['54', '56', '63', '58'], right: 1 }, RACE],
  colors: [{ word: 1, ink: 0 }, { inkOptions: 0 }, RACE],
  impostor: [
    { bubbles: ['PIZZA', '?', 'PIZZA'] },
    { bubbles: ['...', '...', '...'] },
    { bubbles: ['+100', '!', '+100'], best: 1 },
  ],
  likely: [
    { text: '“...”' },
    { bubbles: ['?', '?', '?'] },
    { bubbles: ['+100', '0', '+100'], best: 0 },
  ],
  truth: [
    { text: '“...”' },
    { options: ['A', 'B'], right: 0 },
    { bubbles: ['+100', '+200', '−200'], best: 1 },
  ],
  odd: [{ inks: [1, 1, 3, 1] }, { options: ['A', 'B', 'C', 'D'], right: 2 }, RACE],
  rather: [
    { options: ['A', 'B'] },
    { bubbles: ['A', 'B', 'A'] },
    { bubbles: ['+100', '0', '+100'], best: 0 },
  ],
  shirts: [{ drawing: FISH }, { shirt: '...' }, { bubbles: ['+60', '+20', '+20'], best: 0 }],
  tales: [
    { bubbles: ['“...”', '?', '?'], best: 0 },
    { tales: [17, 3, 24] },
    { tales: [17, 3, 24], best: 1 },
  ],
  bluff: [
    { bubbles: ['...', '...', '...'] },
    { options: ['A', 'B', 'C', 'D'], right: 1 },
    { bubbles: ['+50', '+150', '0'], best: 1 },
  ],
  memory: [
    { faces: [null, 'lion', null] },
    { faces: ['lion', 'lion'] },
    { bubbles: ['3', '5', '4'], best: 1 },
  ],
  taps: [{ screen: 'wait' }, { screen: 'go' }, { bubbles: ['61', '84', '72'], best: 1 }],
  draw: [
    { drawing: FISH },
    { bubbles: ['?', '!', '?'], best: 1 },
    { bubbles: ['+100', '+150', '+125'], best: 1 },
  ],
  friends: [
    { bubbles: ['?', '?', '?'] },
    { options: ['A', 'B', 'C'], right: 1 },
    { bubbles: ['+67', '+150', '0'], best: 1 },
  ],
  bomb: [
    { bomb: true },
    { options: ['54', '56', '63', '58'], right: 1 },
    { bubbles: ['0', '+70', '+60'], best: 1 },
  ],
};
/**
 * Um Super Jogo da Velha do guia. `smalls`: as nove casas de cada tabuleiro pequeno, com `X`, `O` ou `.`.
 * `owners`: quem venceu cada um. `target`: onde a vez joga; -1, em nenhum.
 */
export function superBoard(
  smalls: Readonly<Record<number, string>>,
  owners: string,
  target: number | null,
  last: number | null = null,
): UltimateBoard {
  const marks = (text: string) => [...text.padEnd(9, '.')].map((mark) => '.XO='.indexOf(mark));
  return {
    players: ['', ''],
    cells: Array.from({ length: 9 }, (_, small) => marks(smalls[small] ?? '')).flat(),
    owners: marks(owners),
    target,
    last,
    turn: 0,
    moves: 0,
    remainingMs: 0,
    result: null,
    line: [],
  };
}

const AVATARS: readonly Avatar[] = ['fox', 'panda', 'frog'];
const PIECES: Readonly<Record<string, Avatar>> = { f: 'fox', p: 'panda', g: 'frog' };
const MARKS: Readonly<Record<string, string>> = { '+': '+2', '-': '−2', X: '×', O: 'O', $: '$' };

const isSingle = (grid: readonly string[]) => grid.length === 1 && grid[0]!.length === 1;

/** Largura de cada peça, na mesma medida do estilo: serve para encolher a cena que não cabe. */
function widthOf(art: Art | string): number {
  if (typeof art === 'string') return art === '>' || art === '<' ? 14 : art.length * 9;
  const row = (count: number, size: number) => count * (size + 4) - 4;
  if ('bubbles' in art)
    return art.bubbles.reduce((sum, text) => sum + Math.max(26, text.length * 6 + 6) + 4, -4);
  if ('grid' in art && isSingle(art.grid)) return 24;
  if ('grid' in art) return row(art.grid[0]!.length, 12) - 2 * art.grid[0]!.length;
  if ('options' in art || 'inkOptions' in art) return 84;
  if ('suits' in art) return row(art.suits.length, 24);
  if ('cards' in art) return row(art.cards.length, 24);
  if ('inks' in art) return row(art.inks.length, 20);
  if ('marks' in art) return row(art.marks.length, 'race' in art ? 28 : 18);
  if ('shirt' in art) return 56;
  if ('tales' in art) return row(art.tales.length, 30);
  if ('faces' in art) return row(art.faces.length, 30);
  if ('symbols' in art) return row(art.symbols.length, 32);
  if ('arrows' in art) return row(art.arrows.length, 26);
  if ('hands' in art) return row(art.hands.length, 34);
  if ('mancala' in art) return 100;
  if ('mill' in art) return 46;
  if ('bingo' in art) return 42;
  if ('gallows' in art) return 40;
  if ('darts' in art) return 48;
  if ('pins' in art) return 46;
  if ('pegs' in art) return 46;
  if ('goal' in art) return 74;
  if ('dice' in art) return row(art.dice.length, 22);
  if ('sticks' in art) return row(art.sticks.length, 34);
  if ('dominoes' in art) return row(art.dominoes.length, 56);
  if ('terrains' in art) return row(art.terrains.length, 26);
  if ('point' in art) return 120;
  if ('rope' in art) return 90;
  if ('regions' in art || 'digits' in art || 'slide' in art || 'pipes' in art) return 50;
  if ('flasks' in art) return 64;
  if ('code' in art) return 96;
  if ('chairs' in art) return row(art.chairs.length, 30);
  if ('animals' in art) return row(art.animals.length, 74);
  if ('cups' in art) return row(art.cups, 24);
  if ('doll' in art) return 44;
  if ('field' in art) return 48;
  if ('dots' in art) return 64;
  if ('snakes' in art) return 80;
  if ('ultimate' in art) return 58;
  if ('table' in art) return 50;
  if ('screen' in art) return 28;
  if ('word' in art) return 100;
  if ('text' in art) return art.text.length * 16;
  return 60;
}
/** O que cabe na largura de um passo do guia. */
const ROOM = 108;

@Component({
  selector: 'mv-guide-art',
  imports: [
    TableBoardView,
    UltimateBoardView,
    Chest,
    BingoCard,
    BowlingPins,
    Dartboard,
    PegsBoard,
    Die,
    Chair,
    AnimalCard,
    Cup,
    Doll,
    Gallows,
    MinesBoard,
    SnakesArena,
    MillBoardView,
    Goal,
    MancalaBoardView,
    StickHand,
    CodeRow,
    PathBoard,
    PipesBoard,
    FlasksBoard,
    SlideBoard,
    SudokuBoard,
    QueensBoard,
    SunsBoard,
    Shirt,
    TaleCard,
    TerrainIcon,
    Domino,
    RaceMark,
    SeaMap,
    Arrow,
    BombIcon,
    BossFace,
    ColorCardFace,
    Drawing,
    Glyph,
    HandIcon,
    Ink,
    Rope,
    SuitCardFace,
  ],
  template: `
    @for (art of pieces(); track $index) {
      @if (isSign(art)) {
        @if (art === '>' || art === '<') {
          <mv-arrow class="then" [direction]="art === '>' ? 1 : 3" />
        } @else {
          <strong class="sign">{{ art }}</strong>
        }
      } @else if ('grid' in art) {
        <span class="grid" [class.single]="isSingle(art.grid)">
          @for (row of art.grid; track $index) {
            <span class="row">
              @for (cell of row; track $index) {
                <span class="cell" [attr.data-cell]="cell">
                  @if (avatarOf[cell]; as avatar) {
                    <img alt="" [src]="'avatars/' + avatar + '.svg'" />
                  } @else if (cell === '*') {
                    <mv-glyph [symbol]="3" />
                  } @else if (cell === 'E') {
                    <mv-arrow [direction]="1" />
                  } @else {
                    {{ marks[cell] }}
                  }
                </span>
              }
            </span>
          }
        </span>
      } @else if ('regions' in art) {
        <mv-queens-board
          [size]="sideOf(art.regions)"
          [regions]="art.regions"
          [queens]="art.queens"
          [wrong]="art.wrong ?? []"
        />
      } @else if ('digits' in art) {
        <mv-sudoku-board [given]="art.digits" [columns]="3" [wrong]="art.wrong ?? []" />
      } @else if ('slide' in art) {
        <mv-slide-board [size]="3" [tiles]="art.slide" />
      } @else if ('pipes' in art) {
        <mv-pipes-board [size]="3" [pipes]="art.pipes" />
      } @else if ('flasks' in art) {
        <mv-flasks-board [cells]="art.flasks" [selected]="art.from ?? null" />
      } @else if ('code' in art) {
        <mv-code-row
          [values]="art.code"
          [marked]="art.exact !== undefined"
          [exact]="art.exact ?? 0"
          [near]="art.near ?? 0"
        />
      } @else if ('sky' in art) {
        <mv-suns-board
          [size]="sideOf(art.sky)"
          [given]="art.sky"
          [signs]="art.signs ?? []"
          [wrong]="art.wrong ?? []"
        />
      } @else if ('route' in art) {
        <mv-path-board [size]="art.side" [numbers]="art.numbers" [path]="art.route" />
      } @else if ('ultimate' in art) {
        <mv-ultimate-board [board]="art.ultimate" [colors]="inks" />
      } @else if ('table' in art) {
        <mv-table-board [game]="art.game" [board]="art.table" [colors]="inks" />
      } @else if ('drawing' in art) {
        <mv-drawing class="drawing" [strokes]="art.drawing" />
      } @else if ('text' in art) {
        <strong class="text">{{ art.text }}</strong>
      } @else if ('bubbles' in art) {
        @for (bubble of art.bubbles; track $index) {
          <span class="person" [class.best]="art.best === $index">
            <span class="bubble" [class.quiet]="!bubble">{{ bubble || '–' }}</span>
            <img alt="" [src]="'avatars/' + avatars[$index % avatars.length] + '.svg'" />
          </span>
        }
      } @else if ('options' in art) {
        <span class="options">
          @for (option of art.options; track $index) {
            <span class="choice" [class.best]="art.right === $index">{{ option }}</span>
          }
        </span>
      } @else if ('suits' in art) {
        @for (card of art.suits; track $index) {
          <mv-suit-card [card]="card" />
        }
      } @else if ('cards' in art) {
        @for (card of art.cards; track $index) {
          <mv-color-card [card]="card" />
        }
      } @else if ('inks' in art) {
        @for (ink of art.inks; track $index) {
          <mv-ink [ink]="ink" />
        }
      } @else if ('letters' in art) {
        @for (mark of art.marks; track $index) {
          <span class="tile" [class.near]="mark === 1" [class.right]="mark === 2">
            {{ art.letters[$index] }}
          </span>
        }
      } @else if ('screen' in art) {
        <span class="device" [class.go]="art.screen === 'go'"></span>
      } @else if ('word' in art) {
        <strong class="text inked" [style.color]="'var(--muvuki-ink-' + art.ink + ')'">
          {{ i18n.inks()[art.word] }}
        </strong>
      } @else if ('faces' in art) {
        @for (face of art.faces; track $index) {
          <span class="tile face" [class.up]="face">
            @if (face) {
              <img alt="" [src]="'avatars/' + face + '.svg'" />
            }
          </span>
        }
      } @else if ('shirt' in art) {
        <mv-shirt [shirt]="{ strokes: fish, text: art.shirt, fabric: 1 }" />
      } @else if ('tales' in art) {
        @for (card of art.tales; track $index) {
          <mv-tale-card class="tale" [class.best]="art.best === $index" [card]="card" />
        }
      } @else if ('bomb' in art) {
        <mv-bomb />
      } @else if ('symbols' in art) {
        @for (symbol of art.symbols; track $index) {
          <mv-glyph [symbol]="symbol" />
        }
      } @else if ('arrows' in art) {
        @for (direction of art.arrows; track $index) {
          <mv-arrow [direction]="direction" />
        }
      } @else if ('hands' in art) {
        @for (hand of art.hands; track $index) {
          <mv-hand [hand]="hand" />
        }
      } @else if ('mancala' in art) {
        <mv-mancala-board [board]="art.mancala" [colors]="inks" />
      } @else if ('mill' in art) {
        <mv-mill-board [board]="art.mill" [colors]="inks" />
      } @else if ('bingo' in art) {
        <mv-bingo-card [card]="art.bingo" [marks]="art.line" [line]="art.line" />
      } @else if ('chairs' in art) {
        @for (chair of art.chairs; track $index) {
          <mv-chair [class.missing]="!chair" />
        }
      } @else if ('field' in art) {
        <mv-mines-board [cells]="fieldOf(art.field)" [side]="3" [colors]="inks" />
      } @else if ('dots' in art) {
        <svg class="dots" viewBox="-6 -6 92 52">
          <rect x="-6" y="-6" width="92" height="52" rx="6" fill="var(--muvuki-frame)" />
          @for (box of [0, 1]; track box) {
            <rect
              y="5"
              width="30"
              height="30"
              rx="5"
              [attr.x]="box * 40 + 5"
              [style.fill]="box || art.owner === undefined ? 'var(--muvuki-cell)' : inks[art.owner]"
            />
          }
          @for (line of dotLines; track $index) {
            <path
              [attr.d]="line"
              [style.stroke]="art.dots.includes($index) ? 'white' : 'rgba(255, 255, 255, 0.16)'"
            />
          }
          @for (dot of [0, 40, 80]; track dot) {
            <circle [attr.cx]="dot" cy="0" r="5" />
            <circle [attr.cx]="dot" cy="40" r="5" />
          }
        </svg>
      } @else if ('snakes' in art) {
        <mv-snakes-arena [snakes]="art.snakes" [width]="8" [height]="5" [colors]="inks" />
      } @else if ('doll' in art) {
        <mv-doll [watching]="art.doll" />
      } @else if ('animals' in art) {
        @for (animal of art.animals; track animal) {
          <mv-animal-card only [animal]="animal" [stat]="art.stat ?? 1" />
        }
      } @else if ('cups' in art) {
        @for (cup of cupsOf(art.cups); track cup) {
          <mv-cup [open]="cup === art.ball" />
        }
      } @else if ('gallows' in art) {
        <mv-gallows [misses]="art.gallows" />
      } @else if ('darts' in art) {
        <mv-dartboard [darts]="dartsOf(art.darts)" />
      } @else if ('pins' in art) {
        <mv-bowling-pins [fallen]="art.pins" />
      } @else if ('pegs' in art) {
        <mv-pegs-board [cells]="art.pegs" />
      } @else if ('goal' in art) {
        <mv-goal [kick]="art.goal.kick" [dive]="art.goal.dive" [result]="art.goal.result" />
      } @else if ('dice' in art) {
        @for (die of art.dice; track $index) {
          <mv-die [value]="die" [tone]="art.lit?.includes($index) ? 'lit' : 'plain'" />
        }
      } @else if ('sticks' in art) {
        @for (count of art.sticks; track $index) {
          <mv-stick-hand [count]="count" />
        }
      } @else if ('dominoes' in art) {
        @for (tile of art.dominoes; track $index) {
          <mv-domino [tile]="tile" />
        }
      } @else if ('race' in art) {
        @for (kind of art.marks; track $index) {
          <mv-race-mark [kind]="kind" />
        }
      } @else if ('sea' in art) {
        <mv-sea [sea]="art.sea" />
      } @else if ('chest' in art) {
        <mv-chest [open]="art.chest === 'open'" />
      } @else if ('terrains' in art) {
        @for (terrain of art.terrains; track $index) {
          <mv-terrain class="terrain" [terrain]="terrain" />
        }
      } @else if ('point' in art) {
        <span class="scale"><span class="point" [style.left.%]="art.point"></span></span>
      } @else if ('rope' in art) {
        <mv-rope [value]="art.rope" />
      } @else if ('boss' in art) {
        <mv-boss />
      } @else {
        <span class="options">
          @for (ink of i18n.inks(); track $index) {
            <span class="choice" [class.best]="art.inkOptions === $index">{{ ink }}</span>
          }
        </span>
      }
    }
  `,
  styles: `
    mv-rope {
      width: calc(var(--muvuki-piece) * 90);
    }

    mv-mancala-board {
      width: calc(var(--muvuki-piece) * 100);
    }

    mv-mill-board {
      width: calc(var(--muvuki-piece) * 46);
    }

    mv-bingo-card {
      width: calc(var(--muvuki-piece) * 42);
    }

    mv-chair {
      width: calc(var(--muvuki-piece) * 30);
    }

    mv-chair.missing {
      opacity: 0.18;
    }

    mv-mines-board {
      width: calc(var(--muvuki-piece) * 48);
    }

    mv-snakes-arena {
      width: calc(var(--muvuki-piece) * 80);
    }

    .dots {
      width: calc(var(--muvuki-piece) * 64);
      fill: white;
      stroke-width: 5;
      stroke-linecap: round;
    }

    mv-cup {
      width: calc(var(--muvuki-piece) * 24);
    }

    mv-doll {
      width: calc(var(--muvuki-piece) * 44);
    }

    mv-gallows {
      width: calc(var(--muvuki-piece) * 40);
    }

    mv-dartboard {
      width: calc(var(--muvuki-piece) * 48);
    }

    mv-bowling-pins,
    mv-pegs-board {
      width: calc(var(--muvuki-piece) * 46);
    }

    mv-goal {
      width: calc(var(--muvuki-piece) * 74);
    }

    mv-table-board,
    mv-queens-board,
    mv-suns-board,
    mv-sudoku-board,
    mv-slide-board,
    mv-pipes-board,
    mv-path-board {
      width: calc(var(--muvuki-piece) * 50);
    }

    mv-flasks-board {
      width: calc(var(--muvuki-piece) * 64);
    }

    mv-code-row {
      --muvuki-peg: calc(var(--muvuki-piece) * 18);
    }

    mv-ultimate-board {
      width: calc(var(--muvuki-piece) * 58);
    }

    mv-shirt {
      --muvuki-shirt: calc(var(--muvuki-piece) * 56);
    }

    .tale {
      width: calc(var(--muvuki-piece) * 30);
    }

    .tale.best {
      outline-width: calc(var(--muvuki-piece) * 2);
      outline-style: solid;
      outline-color: var(--muvuki-accent-400);
    }

    .drawing {
      width: calc(var(--muvuki-piece) * 60);
      height: calc(var(--muvuki-piece) * 42);
    }

    /* Tudo em função de --muvuki-art-unit: o painel e o aparelho só mudam o tamanho dela. As cenas largas encolhem. */
    :host {
      --muvuki-piece: calc(var(--muvuki-art-unit) * var(--muvuki-art-scale));
      --muvuki-card-width: calc(var(--muvuki-piece) * 24);
      --muvuki-bomb-size: calc(var(--muvuki-piece) * 46);
      --muvuki-boss-size: calc(var(--muvuki-piece) * 54);
      --muvuki-hand-size: calc(var(--muvuki-piece) * 34);
      --muvuki-domino-size: calc(var(--muvuki-piece) * 28);
      --muvuki-die-size: calc(var(--muvuki-piece) * 22);
      --muvuki-mark-size: calc(var(--muvuki-piece) * 24);
      --muvuki-cell-size: calc(var(--muvuki-piece) * 7.5);
      --muvuki-chest-size: calc(var(--muvuki-piece) * 50);
      --muvuki-arrow-size: calc(var(--muvuki-piece) * 26);
      --muvuki-glyph-size: calc(var(--muvuki-piece) * 32);
      --muvuki-ink-size: calc(var(--muvuki-piece) * 20);

      display: grid;
      grid-auto-flow: column;
      align-content: center;
      align-items: center;
      justify-content: center;
      column-gap: calc(var(--muvuki-piece) * 4);
      box-sizing: border-box;
      height: calc(var(--muvuki-art-unit) * 56);
      font-size: calc(var(--muvuki-piece) * 9);
      font-weight: 700;
      text-align: center;
    }

    .then {
      --muvuki-arrow-size: calc(var(--muvuki-piece) * 14);

      color: var(--shy-color-text-muted);
    }

    .sign {
      color: var(--muvuki-accent-text);
      font-size: calc(var(--muvuki-piece) * 15);
      line-height: 1;
      white-space: nowrap;
    }

    .grid {
      display: grid;
      row-gap: calc(var(--muvuki-piece) * 1.5);
    }

    .row {
      display: grid;
      grid-auto-flow: column;
      column-gap: calc(var(--muvuki-piece) * 1.5);
    }

    .cell {
      --muvuki-glyph-size: calc(var(--muvuki-piece) * 9);
      --muvuki-arrow-size: calc(var(--muvuki-piece) * 8);

      display: grid;
      align-content: center;
      justify-content: center;
      width: calc(var(--muvuki-piece) * 12);
      height: calc(var(--muvuki-piece) * 12);
      border-top-left-radius: calc(var(--muvuki-piece) * 2.5);
      border-top-right-radius: calc(var(--muvuki-piece) * 2.5);
      border-bottom-right-radius: calc(var(--muvuki-piece) * 2.5);
      border-bottom-left-radius: calc(var(--muvuki-piece) * 2.5);
      background-color: var(--shy-color-neutral-soft);
      font-size: calc(var(--muvuki-piece) * 8);
      line-height: 1;

      img {
        width: calc(var(--muvuki-piece) * 10.5);
        height: calc(var(--muvuki-piece) * 10.5);
      }
    }

    /* Uma casa sozinha aparece maior, para dar para ver de longe. */
    .single .cell {
      transform: scale(2);
      margin-right: calc(var(--muvuki-piece) * 6);
      margin-left: calc(var(--muvuki-piece) * 6);
    }

    .cell[data-cell=' '] {
      background-color: transparent;
    }

    .cell[data-cell='x'] {
      background-color: var(--shy-neutral-500);
    }

    .cell[data-cell='#'] {
      background-color: var(--muvuki-ink-1);
    }

    .cell[data-cell='P'] {
      background-color: var(--shy-primary-500);
    }

    .cell[data-cell='L'],
    .cell[data-cell='E'] {
      background-color: var(--muvuki-accent-400);
      color: var(--muvuki-on-accent);
    }

    .cell[data-cell='*'],
    .cell[data-cell='$'] {
      color: var(--muvuki-ink-text-3);
    }

    .cell[data-cell='+'] {
      color: var(--muvuki-ink-text-2);
    }

    .cell[data-cell='-'],
    .cell[data-cell='X'] {
      color: var(--muvuki-ink-text-0);
    }

    .cell[data-cell='0'] {
      background-color: var(--muvuki-ink-0);
    }

    .cell[data-cell='3'] {
      background-color: var(--muvuki-ink-3);
    }

    .cell[data-cell='0'],
    .cell[data-cell='3'] {
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
    }

    .text {
      color: var(--muvuki-accent-text);
      font-size: calc(var(--muvuki-piece) * 26);
      line-height: 1;
    }

    .person {
      display: grid;
      justify-items: center;
      row-gap: calc(var(--muvuki-piece) * 3);

      img {
        width: calc(var(--muvuki-piece) * 22);
        height: calc(var(--muvuki-piece) * 22);
      }
    }

    .bubble,
    .choice {
      min-width: calc(var(--muvuki-piece) * 26);
      box-sizing: border-box;
      padding-top: calc(var(--muvuki-piece) * 3);
      padding-right: calc(var(--muvuki-piece) * 3);
      padding-bottom: calc(var(--muvuki-piece) * 3);
      padding-left: calc(var(--muvuki-piece) * 3);
      border-top-left-radius: calc(var(--muvuki-piece) * 4);
      border-top-right-radius: calc(var(--muvuki-piece) * 4);
      border-bottom-right-radius: calc(var(--muvuki-piece) * 4);
      border-bottom-left-radius: calc(var(--muvuki-piece) * 4);
      background-color: var(--shy-color-neutral-soft);
      white-space: nowrap;
    }

    .quiet {
      visibility: hidden;
    }

    .best .bubble,
    .choice.best,
    .go {
      background-color: var(--muvuki-accent-400);
      color: var(--muvuki-on-accent);
    }

    .options {
      display: grid;
      grid-template-columns: 1fr 1fr;
      row-gap: calc(var(--muvuki-piece) * 4);
      column-gap: calc(var(--muvuki-piece) * 4);
    }

    .choice {
      min-width: calc(var(--muvuki-piece) * 40);
    }

    .tile {
      display: grid;
      align-content: center;
      width: calc(var(--muvuki-piece) * 18);
      height: calc(var(--muvuki-piece) * 18);
      border-top-left-radius: calc(var(--muvuki-piece) * 3);
      border-top-right-radius: calc(var(--muvuki-piece) * 3);
      border-bottom-right-radius: calc(var(--muvuki-piece) * 3);
      border-bottom-left-radius: calc(var(--muvuki-piece) * 3);
      background-color: var(--shy-neutral-600);
      color: var(--shy-neutral-50);
      font-size: calc(var(--muvuki-piece) * 11);
    }

    .terrain {
      --muvuki-cell-size: calc(var(--muvuki-piece) * 26);
    }

    .scale {
      position: relative;
      width: calc(var(--muvuki-piece) * 120);
      height: calc(var(--muvuki-piece) * 16);
      border-top-left-radius: calc(var(--muvuki-piece) * 5);
      border-top-right-radius: calc(var(--muvuki-piece) * 5);
      border-bottom-right-radius: calc(var(--muvuki-piece) * 5);
      border-bottom-left-radius: calc(var(--muvuki-piece) * 5);
      background-image: linear-gradient(to right, var(--muvuki-ink-1), var(--muvuki-ink-0));
    }

    .point {
      position: absolute;
      top: calc(var(--muvuki-piece) * -6);
      width: calc(var(--muvuki-piece) * 8);
      height: calc(var(--muvuki-piece) * 28);
      background-color: var(--muvuki-accent-400);
    }

    .face {
      justify-content: center;
      width: calc(var(--muvuki-piece) * 30);
      height: calc(var(--muvuki-piece) * 30);
      background-color: var(--shy-primary-700);

      img {
        width: calc(var(--muvuki-piece) * 22);
        height: calc(var(--muvuki-piece) * 22);
      }
    }

    .up {
      background-color: white;
    }

    .near {
      background-color: var(--muvuki-ink-3);
      color: var(--muvuki-on-player);
    }

    .right {
      background-color: var(--muvuki-ink-2);
      color: var(--muvuki-on-player);
    }

    .device {
      width: calc(var(--muvuki-piece) * 28);
      height: calc(var(--muvuki-piece) * 50);
      border-top-left-radius: calc(var(--muvuki-piece) * 5);
      border-top-right-radius: calc(var(--muvuki-piece) * 5);
      border-bottom-right-radius: calc(var(--muvuki-piece) * 5);
      border-bottom-left-radius: calc(var(--muvuki-piece) * 5);
      background-color: var(--shy-primary-900);
      box-shadow: inset 0 0 0 calc(var(--muvuki-piece) * 2) var(--shy-neutral-400);
    }

    .device.go {
      background-color: var(--muvuki-accent-400);
    }
  `,
  host: { '[style.--muvuki-art-scale]': 'scale()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideArt {
  protected readonly fish = FISH;
  readonly pieces = input.required<readonly (Art | string)[]>();
  protected readonly sideOf = (regions: readonly number[]) => Math.sqrt(regions.length);
  protected readonly i18n = inject(I18n);
  protected readonly avatars = AVATARS;
  protected readonly avatarOf = PIECES;
  protected readonly marks = MARKS;
  protected readonly inks = ['var(--muvuki-ink-1)', 'var(--muvuki-ink-3)'];
  /** As quatro linhas deitadas e as três em pé de dois quadrados: `dots` usa esta ordem. */
  protected readonly dotLines = [
    'M0 0h40',
    'M40 0h40',
    'M0 40h40',
    'M40 40h40',
    'M0 0v40',
    'M40 0v40',
    'M80 0v40',
  ];
  protected fieldOf(field: string): readonly number[] {
    return [...field].map((mark) =>
      mark === '*' ? MINES.found : mark === '.' ? MINES.hidden : Number(mark),
    );
  }
  protected cupsOf(count: number): readonly number[] {
    return Array.from({ length: count }, (_, cup) => cup);
  }
  protected dartsOf(points: readonly (readonly [number, number])[]) {
    return points.map(([x, y], index) => ({ x, y, color: this.inks[index]! }));
  }
  protected readonly isSingle = isSingle;
  /** Encolhe o que não cabe na largura e o desenho de seis opções, que tem três linhas. */
  protected readonly scale = computed(() => {
    const pieces = this.pieces();
    const first = pieces[0]!;
    if (pieces.length === 1 && typeof first !== 'string' && 'options' in first)
      return first.options.length > 4 ? 0.75 : 1;
    const gaps = 4 * (pieces.length - 1);
    return Math.min(1, ROOM / pieces.reduce<number>((sum, art) => sum + widthOf(art), gaps));
  });

  protected isSign(art: Art | string): art is string {
    return typeof art === 'string';
  }
}
