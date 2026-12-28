import { OLD_MAID, type GameAction, type OldMaidView, type SuitCard } from '@muvuki/shared';
import { CardGame, type CardSeatState } from './card-game.ts';
import { suitDeck } from './cards.ts';
import type { GameContext, RobotMove } from './game.ts';

const PAIRS_EACH = 2.5;

/** Tira os pares de valores iguais e devolve o que sobrou. */
export function dropPairs(hand: readonly SuitCard[]): SuitCard[] {
  const kept: SuitCard[] = [];
  for (const card of hand) {
    const twin = kept.findIndex(({ rank }) => rank === card.rank);
    if (twin < 0) kept.push(card);
    else kept.splice(twin, 1);
  }
  return kept;
}

/** Mico: puxe uma carta de alguém, forme pares e não termine com o mico na mão. */
export class OldMaidGame extends CardGame {
  private out = 0;
  private drawn: { seat: number; from: number; card: SuitCard; isPair: boolean } | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step || !this.isTurnOf(playerId)) return;
    if (action.option >= this.target.hand.length) return;
    this.noteMove(playerId);
    this.draw(action.option, now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (!this.isTurnOf(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_200, 1_200),
      action: () => ({ type: 'choose', round: this.step, option: this.guess() }),
    };
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.isOver) return this.nextRound(now);
    this.noteMiss(this.current.id);
    this.draw(this.guess(), now);
  }

  override view(viewer: string | null, now: number): OldMaidView {
    const { drawn } = this;
    const isSeen = drawn && (drawn.isPair || this.seats[drawn.seat]!.id === viewer);
    return {
      ...this.common('oldmaid', viewer, now),
      phase: this.isOver ? 'reveal' : 'playing',
      targetId: this.isOver ? null : this.target.id,
      drawn: drawn && {
        playerId: this.seats[drawn.seat]!.id,
        fromId: this.seats[drawn.from]!.id,
        isPair: drawn.isPair,
        // Sem par, só quem puxou sabe o que veio.
        card: isSeen ? drawn.card : null,
      },
    };
  }

  private get target(): CardSeatState {
    return this.seats[this.after(this.turn)]!;
  }

  private guess(): number {
    return Math.floor(this.context.random() * this.target.hand.length);
  }

  private draw(option: number, now: number): void {
    const from = this.after(this.turn);
    const seat = this.current;
    const [card] = this.seats[from]!.hand.splice(option, 1);
    const count = seat.hand.length;
    // Embaralha, para ninguém seguir a carta com os olhos.
    seat.hand = this.shuffle(dropPairs([...seat.hand, card!]));
    this.drawn = { seat: this.turn, from, card: card!, isPair: seat.hand.length < count };
    this.leave(this.seats[from]!);
    this.leave(seat);
    this.go(this.after(this.turn), now);
  }

  private leave(seat: CardSeatState): void {
    if (!seat.hand.length && seat.place === null) seat.place = this.out++;
  }

  /** Passa a vez ou, com uma pessoa só com cartas, encerra: é ela que ficou com o mico. */
  private go(index: number, now: number): void {
    const left = this.seats.filter(({ hand }) => hand.length);
    if (left.length > 1) return this.openSeat(index, now);
    left[0]!.place = this.seats.length - 1;
    this.close(now);
  }

  protected override deal(now: number): void {
    const { length } = this.seats;
    // Primeiro um par de cada valor, e só com muita gente os outros dois naipes.
    const deck = suitDeck();
    const half = (suits: readonly number[]) =>
      this.shuffle(deck.filter(({ suit, rank }) => suit === suits[0]! && rank)).map((card) =>
        suits.map((suit) => ({ ...card, suit })),
      );
    const pairs = [...half([0, 1]), ...half([2, 3])].slice(0, Math.round(length * PAIRS_EACH));
    const cards = this.shuffle([...pairs.flat(), OLD_MAID]);
    this.out = 0;
    this.drawn = null;
    this.isOver = false;
    this.seats.forEach((seat, index) => {
      seat.hand = dropPairs(cards.filter((_, card) => card % length === index));
      seat.place = null;
    });
    for (const seat of this.seats) this.leave(seat);
    const first = this.round % length;
    this.go(this.seats[first]!.hand.length ? first : this.after(first), now);
  }
}
