import type { HeartsView, SuitCard } from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import type { GameContext } from './game.ts';
import { TrickGame } from './trick-game.ts';

/** Mais que isso, a rodada fica longa demais para uma festa. */
const MAX_HAND = 10;
const SPADES = 0;
const HEARTS = 1;
const QUEEN = 12;
const QUEEN_WORTH = 5;
/** Com menos que isso em jogo, levar tudo é acaso, e não uma virada. */
const SWEEP = 8;

export const penaltyOf = ({ rank, suit }: SuitCard) =>
  suit === HEARTS ? 1 : suit === SPADES && rank === QUEEN ? QUEEN_WORTH : 0;

/** Os índices das cartas que podem sair agora. */
export function heartsOptions(
  hand: readonly SuitCard[],
  led: number | null,
  isBroken: boolean,
): number[] {
  const all = hand.map((_, index) => index);
  const fits = all.filter((index) => {
    const { suit } = hand[index]!;
    return led === null ? isBroken || suit !== HEARTS : suit === led;
  });
  return fits.length ? fits : all;
}

/** Copas: ninguém quer levar as cartas de copas nem a dama de espadas. */
export class HeartsGame extends TrickGame {
  private isBroken = false;

  constructor(context: GameContext, now: number) {
    super(context);
    this.deal(now);
  }

  override view(viewer: string | null, now: number): HeartsView {
    const common = this.common('hearts', viewer, now);
    return {
      ...common,
      ...this.trickView(viewer),
      phase: this.isOver ? 'reveal' : this.isShowing ? 'trick' : 'playing',
      turn: this.isShowing ? null : common.turn,
    };
  }

  protected override options(): number[] {
    return heartsOptions(this.current.hand, this.led, this.isBroken);
  }

  protected override play(option: number, now: number): void {
    if (this.current.hand[option]!.suit === HEARTS) this.isBroken = true;
    super.play(option, now);
  }

  protected override collect(seat: number, cards: readonly SuitCard[]): void {
    this.seats[seat]!.score! += cards.reduce((sum, card) => sum + penaltyOf(card), 0);
  }

  protected override finish(now: number): void {
    const scores = this.seats.map(({ score }) => score!);
    const total = scores.reduce((sum, score) => sum + score, 0);
    const worst = Math.max(...scores);
    if (worst === total && total >= SWEEP) {
      // Levar tudo de propósito vira o jogo.
      this.rank(({ score }) => (score === total ? 0 : 1));
      return this.close(now, ({ score }) => (score === total ? 100 : 0));
    }
    this.rank(({ score }) => score!);
    this.close(now, ({ score }) => (worst ? Math.round(100 * (1 - score! / worst)) : 100));
  }

  protected override deal(now: number): void {
    const size = Math.min(MAX_HAND, Math.floor(52 / this.seats.length));
    this.handOut(this.shuffle(suitDeck()), size, (hand) =>
      hand.sort((a, b) => a.suit - b.suit || a.rank - b.rank),
    );
    for (const seat of this.seats) seat.score = 0;
    this.isBroken = false;
    this.openTrick(this.round % this.seats.length, now);
  }

  /** Foge da vaza com a maior carta que ainda perde, e se livra das piores quando falta o naipe. */
  protected override suggest(): number {
    const { hand } = this.current;
    const options = this.options().sort((a, b) => hand[a]!.rank - hand[b]!.rank);
    if (this.led === null) return options[0]!;
    if (hand[options[0]!]!.suit !== this.led)
      return options.sort(
        (a, b) => penaltyOf(hand[b]!) - penaltyOf(hand[a]!) || hand[b]!.rank - hand[a]!.rank,
      )[0]!;
    const top = Math.max(
      ...this.trick.filter(({ card }) => card.suit === this.led).map(({ card }) => card.rank),
    );
    const losing = options.filter((option) => hand[option]!.rank < top);
    const isLast = this.trick.length === this.seats.length - 1;
    return losing.at(-1) ?? (isLast ? options.at(-1)! : options[0]!);
  }
}
