import { RUMMY, type GameAction, type RummyView, type SuitCard } from '@muvuki/shared';
import { CardGame } from './card-game.ts';
import { suitDeck } from './cards.ts';
import type { GameContext, RobotMove } from './game.ts';

const HAND = 9;
/** Depois de tantas voltas, vence quem tem mais cartas em jogos. */
const MAX_LAPS = 15;
const PER_CARD = 5;

/** Trinca ou quadra de naipes diferentes, ou sequência do mesmo naipe. O ás serve antes do 2 e depois do rei. */
export function isMeld(cards: readonly SuitCard[]): boolean {
  if (cards.length < 3) return false;
  const suits = new Set(cards.map(({ suit }) => suit));
  if (new Set(cards.map(({ rank }) => rank)).size === 1) return suits.size === cards.length;
  if (suits.size > 1) return false;
  const isRun = (ranks: number[]) =>
    ranks.sort((a, b) => a - b).every((rank, index) => rank === ranks[0]! + index);
  return (
    isRun(cards.map(({ rank }) => rank)) || isRun(cards.map(({ rank }) => (rank === 14 ? 1 : rank)))
  );
}

/** Os jogos que juntam mais cartas da mão, em índices. */
export function bestMelds(hand: readonly SuitCard[]): number[][] {
  const melds: number[][] = [];
  const collect = (from: number, picked: number[]) => {
    if (picked.length >= 3 && isMeld(picked.map((index) => hand[index]!))) melds.push(picked);
    // Uma sequência de seis são duas de três.
    if (picked.length < 5)
      for (let index = from; index < hand.length; index++) {
        const [first] = picked;
        const fits =
          first === undefined ||
          hand[first]!.suit === hand[index]!.suit ||
          hand[first]!.rank === hand[index]!.rank;
        if (fits) collect(index + 1, [...picked, index]);
      }
  };
  collect(0, []);
  let best: number[][] = [];
  const size = (list: readonly number[][]) => list.reduce((sum, meld) => sum + meld.length, 0);
  const search = (from: number, chosen: number[][]) => {
    if (size(chosen) > size(best)) best = chosen;
    for (let index = from; index < melds.length; index++) {
      const meld = melds[index]!;
      if (!chosen.some((other) => other.some((card) => meld.includes(card))))
        search(index + 1, [...chosen, meld]);
    }
  };
  search(0, []);
  return best;
}

const meldedCount = (hand: readonly SuitCard[]) => bestMelds(hand).flat().length;

/** Quanto a mão vale para um robô: jogos prontos e pares a caminho. */
function worth(hand: readonly SuitCard[]): number {
  const melded = bestMelds(hand).flat();
  const loose = hand.filter((_, index) => !melded.includes(index));
  let near = 0;
  loose.forEach((card, index) => {
    for (const other of loose.slice(index + 1)) {
      const gap = Math.abs(card.rank - other.rank);
      if (card.suit === other.suit ? gap === 1 || gap === 2 : gap === 0) near++;
    }
  });
  return melded.length * 10 + near * 2;
}

/** Pife: compre uma carta, descarte outra e feche a mão em trincas e sequências. */
export class RummyGame extends CardGame {
  private stage: RummyView['pick'] = 'draw';
  private stock: SuitCard[] = [];
  private discards: SuitCard[] = [];
  private turns = 0;
  private last: RummyView['last'] = null;
  private fresh: SuitCard | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step || !this.isTurnOf(playerId)) return;
    const { option } = action;
    if (this.stage === 'draw' ? option > RUMMY.discard : option >= this.current.hand.length) return;
    this.noteMove(playerId);
    this.play(option, now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (!this.isTurnOf(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 900, 1_300),
      action: () => ({ type: 'choose', round: this.step, option: this.suggest() }),
    };
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.isOver) return this.nextRound(now);
    this.noteMiss(this.current.id);
    this.play(this.suggest(), now);
  }

  override view(viewer: string | null, now: number): RummyView {
    const common = this.common('rummy', viewer, now);
    const own = this.seats.find(({ id }) => id === viewer);
    const winner = this.seats.find(({ place, hand }) => place === 0 && meldedCount(hand) === HAND);
    return {
      ...common,
      phase: this.isOver ? 'reveal' : 'playing',
      pick: this.stage,
      stock: this.stock.length,
      discard: this.discards.at(-1) ?? null,
      last: this.last,
      yourMelds: own ? bestMelds(own.hand) : [],
      yourNew:
        this.fresh && viewer !== null && this.isTurnOf(viewer)
          ? this.current.hand.indexOf(this.fresh)
          : null,
      winnerMelds:
        this.isOver && winner
          ? bestMelds(winner.hand).map((meld) => meld.map((index) => winner.hand[index]!))
          : null,
    };
  }

  private play(option: number, now: number): void {
    const seat = this.current;
    if (this.stage === 'draw') {
      const isStock = option === RUMMY.stock;
      const card = (isStock ? this.stock.pop() : this.discards.pop())!;
      this.last = { playerId: seat.id, from: isStock ? 'stock' : 'discard' };
      this.fresh = card;
      seat.hand = this.sorted([...seat.hand, card]);
      this.stage = 'discard';
      return this.openSeat(this.turn, now);
    }
    this.discards.push(...seat.hand.splice(option, 1));
    this.stage = 'draw';
    this.fresh = null;
    this.turns++;
    if (!this.stock.length) {
      const top = this.discards.pop()!;
      this.stock = this.shuffle(this.discards);
      this.discards = [top];
    }
    const isWin = meldedCount(seat.hand) === HAND;
    if (isWin || this.turns >= MAX_LAPS * this.seats.length) return this.finish(isWin, now);
    this.openSeat((this.turn + 1) % this.seats.length, now);
  }

  private finish(isWin: boolean, now: number): void {
    for (const seat of this.seats) seat.score = meldedCount(seat.hand);
    this.rank(({ score }) => -score!);
    this.close(now, ({ score, place }) => (isWin && !place ? 100 : score! * PER_CARD));
  }

  protected override deal(now: number): void {
    const decks = this.seats.length > 6 ? 3 : 2;
    const cards = this.shuffle(Array.from({ length: decks }, suitDeck).flat());
    this.stock = this.handOut(cards, HAND, () => {});
    for (const seat of this.seats) seat.hand = this.sorted(seat.hand);
    this.discards = [this.stock.pop()!];
    this.stage = 'draw';
    this.turns = 0;
    this.last = null;
    this.fresh = null;
    this.openSeat(this.round % this.seats.length, now);
  }

  /** Os jogos prontos primeiro, e o resto por naipe. */
  private sorted(hand: readonly SuitCard[]): SuitCard[] {
    const cards = [...hand].sort((a, b) => a.suit - b.suit || a.rank - b.rank);
    const melds = bestMelds(cards);
    const used = melds.flat();
    return [
      ...melds.flat().map((index) => cards[index]!),
      ...cards.filter((_, index) => !used.includes(index)),
    ];
  }

  private suggest(): number {
    const { hand } = this.current;
    const bestLeft = (cards: readonly SuitCard[]) =>
      cards
        .map((_, index) => worth(cards.filter((_, other) => other !== index)))
        .reduce((best, value, index, all) => (value > all[best]! ? index : best), 0);
    if (this.stage === 'discard') return bestLeft(hand);
    const more = [...hand, this.discards.at(-1)!];
    const drop = bestLeft(more);
    const after = worth(more.filter((_, index) => index !== drop));
    return after >= worth(hand) + 6 ? RUMMY.discard : RUMMY.stock;
  }
}
