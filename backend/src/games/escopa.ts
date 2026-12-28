import type { EscopaBoard, EscopaPlay, EscopaView, PairBoard, SuitCard } from '@muvuki/shared';
import { escopaWorth } from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { PairsGame } from './pairs.ts';

const HAND = 3;
const OPEN = 4;
const TARGET = 15;
/** Combinações por carta: na prática nunca passa disso, e a ação só aceita números pequenos. */
const MAX_TAKES = 30;
const DIAMONDS = 3;

type Two<T> = readonly [T, T];

/** O que só o servidor sabe da partida. */
interface Deal extends EscopaBoard {
  readonly hands: Two<readonly SuitCard[]>;
  readonly stock: readonly SuitCard[];
  readonly piles: Two<readonly SuitCard[]>;
  readonly lastTaker?: 0 | 1 | undefined;
}

/** Os grupos de cartas da mesa que somam `left`. */
function sumsTo(table: readonly SuitCard[], left: number, from = 0): number[][] {
  if (!left) return [[]];
  return table.flatMap((card, index) =>
    index < from || escopaWorth(card) > left
      ? []
      : sumsTo(table, left - escopaWorth(card), index + 1).map((rest) => [index, ...rest]),
  );
}

/** Tudo o que dá para fazer com a mão. A carta que pode levar alguma coisa tem de levar. */
export function escopaPlays(hand: readonly SuitCard[], table: readonly SuitCard[]): EscopaPlay[] {
  return hand.flatMap((card, index) => {
    const takes = sumsTo(table, TARGET - escopaWorth(card)).slice(0, MAX_TAKES);
    return (takes.length ? takes : [[]]).map((cells) => ({ card: index, takes: cells }));
  });
}

/** Um ponto por escopa, pelo sete de ouros e por ter mais cartas, mais ouros e mais setes. */
export function escopaPoints(piles: Two<readonly SuitCard[]>, sweeps: Two<number>): Two<number> {
  const points: [number, number] = [...sweeps];
  const tests: ((card: SuitCard) => boolean)[] = [
    () => true,
    ({ suit }) => suit === DIAMONDS,
    ({ rank }) => rank === 7,
    ({ rank, suit }) => rank === 7 && suit === DIAMONDS,
  ];
  for (const test of tests) {
    const [first, second] = piles.map((pile) => pile.filter(test).length) as [number, number];
    if (first !== second) points[first > second ? 0 : 1]++;
  }
  return points;
}

export class EscopaGame extends PairsGame<Deal> {
  override view(viewer: string | null, now: number): EscopaView {
    const { boards, ...base } = this.baseView(viewer, now);
    const own = boards.find(({ players }) => players.includes(viewer ?? ''));
    const hand = own?.hands[own.players.indexOf(viewer!)] ?? [];
    return {
      id: 'escopa',
      ...base,
      boards: boards.map(
        ({ hands: _hands, stock: _stock, piles: _piles, lastTaker: _last, ...board }) => board,
      ),
      yourHand: hand,
      yourPlays: own ? escopaPlays(hand, own.table) : [],
    };
  }

  protected override emptyBoard(start: Omit<PairBoard, 'cells'>): Deal {
    const deck = this.shuffle(suitDeck().filter(({ rank }) => rank < 8 || rank > 10));
    const stock = deck.slice(OPEN + HAND * 2);
    return {
      ...start,
      cells: [],
      table: deck.slice(0, OPEN),
      hands: [deck.slice(OPEN, OPEN + HAND), deck.slice(OPEN + HAND, OPEN + HAND * 2)],
      stock,
      deck: stock.length,
      piles: [[], []],
      taken: [0, 0],
      sweeps: [0, 0],
      points: [0, 0],
      last: null,
    };
  }

  protected override options({ hands, turn, table }: Deal): readonly number[] {
    return escopaPlays(hands[turn], table).map((_, index) => index);
  }

  protected override play(board: Deal, option: number): Deal {
    const { turn } = board;
    const { card: index, takes } = escopaPlays(board.hands[turn], board.table)[option]!;
    const card = board.hands[turn][index]!;
    const taken = takes.map((cell) => board.table[cell]!);
    let table = board.table.filter((_, cell) => !takes.includes(cell));
    if (!taken.length) table = [...table, card];
    const isSweep = !!taken.length && !table.length;
    const hands: [readonly SuitCard[], readonly SuitCard[]] = [...board.hands];
    hands[turn] = hands[turn].filter((_, cell) => cell !== index);
    const piles: [readonly SuitCard[], readonly SuitCard[]] = [...board.piles];
    if (taken.length) piles[turn] = [...piles[turn], card, ...taken];
    const sweeps: [number, number] = [...board.sweeps];
    if (isSweep) sweeps[turn]++;
    const lastTaker = taken.length ? turn : board.lastTaker;
    const stock = [...board.stock];
    let isOver = false;
    if (!hands[0].length && !hands[1].length) {
      isOver = !stock.length;
      hands[0] = stock.splice(0, HAND);
      hands[1] = stock.splice(0, HAND);
      // O que sobra na mesa é de quem levou por último.
      if (isOver && lastTaker !== undefined) {
        piles[lastTaker] = [...piles[lastTaker], ...table];
        table = [];
      }
    }
    const points = escopaPoints(piles, sweeps);
    return {
      ...board,
      table,
      hands,
      stock,
      piles,
      sweeps,
      points,
      deck: stock.length,
      taken: [piles[0].length, piles[1].length],
      last: { side: turn, card, taken, isSweep },
      lastTaker,
      result: !isOver ? null : points[0] === points[1] ? 'draw' : points[0] > points[1] ? 0 : 1,
    };
  }

  /** Prefere limpar a mesa, os setes e os ouros, e evita deixar a mesa pronta para uma escopa. */
  protected override bestOption({ hands, turn, table }: Deal, skill: number): number {
    const prize = ({ rank, suit }: SuitCard) =>
      1 + (suit === DIAMONDS ? 1.5 : 0) + (rank === 7 ? 3 : 0);
    const rates = escopaPlays(hands[turn], table).map(({ card, takes }) => {
      const played = hands[turn][card]!;
      const left = table.filter((_, cell) => !takes.includes(cell));
      const sum = left.reduce((total, item) => total + escopaWorth(item), 0);
      const luck = this.context.random() * (1 - skill) * 6;
      if (!takes.length) {
        const total = sum + escopaWorth(played);
        return luck - prize(played) - (total >= 5 && total < TARGET ? 3 : 0);
      }
      const gain = takes.reduce((worth, cell) => worth + prize(table[cell]!), prize(played));
      return luck + gain + (left.length ? (sum < TARGET ? -2 : 0) : 8);
    });
    return rates.indexOf(Math.max(...rates));
  }

  protected override lateOption(board: Deal): number {
    return this.bestOption(board, 0.5);
  }
}
