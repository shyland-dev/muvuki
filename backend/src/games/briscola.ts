import {
  BRISCOLA_VALUES,
  type BriscolaBoard,
  type BriscolaView,
  type PairBoard,
  type SuitCard,
} from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { PairsGame } from './pairs.ts';

const HAND = 3;
const HALF = 60;
const ORDER = [...BRISCOLA_VALUES.keys()];

/** O que só o servidor sabe da partida. */
interface Deal extends BriscolaBoard {
  readonly hands: readonly [readonly SuitCard[], readonly SuitCard[]];
  /** A próxima carta é a primeira; a última é o trunfo. */
  readonly stock: readonly SuitCard[];
}

export const valueOf = ({ rank }: SuitCard) => BRISCOLA_VALUES.get(rank)!;

/** A segunda carta só vence com trunfo ou com uma mais forte do mesmo naipe. */
export function beatsLead(lead: SuitCard, reply: SuitCard, trump: number): boolean {
  if (reply.suit !== lead.suit) return reply.suit === trump;
  return ORDER.indexOf(reply.rank) < ORDER.indexOf(lead.rank);
}

export class BriscolaGame extends PairsGame<Deal> {
  override view(viewer: string | null, now: number): BriscolaView {
    const { boards, ...base } = this.baseView(viewer, now);
    const own = boards.find(({ players }) => players.includes(viewer ?? ''));
    return {
      id: 'briscola',
      ...base,
      boards: boards.map(({ hands: _hands, stock: _stock, ...board }) => board),
      yourHand: own?.hands[own.players.indexOf(viewer!)] ?? [],
    };
  }

  protected override emptyBoard(start: Omit<PairBoard, 'cells'>): Deal {
    const deck = this.shuffle(suitDeck().filter(({ rank }) => BRISCOLA_VALUES.has(rank)));
    const stock = deck.slice(HAND * 2);
    return {
      ...start,
      cells: [],
      hands: [deck.slice(0, HAND), deck.slice(HAND, HAND * 2)],
      stock,
      trump: stock.at(-1)!,
      deck: stock.length,
      trick: null,
      last: null,
      points: [0, 0],
    };
  }

  protected override options({ hands, turn }: Deal): readonly number[] {
    return hands[turn].map((_, index) => index);
  }

  protected override play(board: Deal, option: number): Deal {
    const { turn, trick, trump } = board;
    const card = board.hands[turn][option]!;
    const kept = board.hands[turn].filter((_, index) => index !== option);
    const hands: [readonly SuitCard[], readonly SuitCard[]] = [...board.hands];
    hands[turn] = kept;
    if (!trick) return { ...board, hands, trick: { side: turn, card } };
    const winner = beatsLead(trick.card, card, trump.suit) ? turn : trick.side;
    const points: [number, number] = [...board.points];
    points[winner] += valueOf(trick.card) + valueOf(card);
    const stock = [...board.stock];
    if (stock.length)
      for (const side of [winner, winner ? 0 : 1] as const)
        hands[side] = [...hands[side], stock.shift()!];
    const isOver = !hands[0].length && !hands[1].length;
    return {
      ...board,
      hands,
      stock,
      deck: stock.length,
      trick: null,
      last: { cards: trick.side ? [card, trick.card] : [trick.card, card], winner },
      points,
      result: !isOver ? null : points[0] === HALF ? 'draw' : points[0] > HALF ? 0 : 1,
    };
  }

  /** Quem ganha a vaza abre a seguinte. */
  protected override nextTurn({ trick, last }: Deal, turn: 0 | 1): 0 | 1 {
    return trick ? (turn ? 0 : 1) : last!.winner;
  }

  /** Abre com a mais barata. Na resposta, leva a vaza quando ela vale mais do que a carta gasta. */
  protected override bestOption({ hands, turn, trick, trump }: Deal, skill: number): number {
    const cost = (card: SuitCard) => valueOf(card) + (card.suit === trump.suit ? 6 : 0);
    const rate = (card: SuitCard) => {
      const isTaken = trick && beatsLead(trick.card, card, trump.suit);
      const gain = !trick ? 0 : isTaken ? valueOf(trick.card) * 2 + valueOf(card) : 0;
      return gain - cost(card) + this.context.random() * (1 - skill) * 12;
    };
    const rates = hands[turn].map(rate);
    return rates.indexOf(Math.max(...rates));
  }

  protected override lateOption(board: Deal): number {
    return this.bestOption(board, 0.5);
  }
}
