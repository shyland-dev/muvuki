import type { GameAction, HeartsView, SuitCard } from '@muvuki/shared';
import { CardGame } from './card-game.ts';
import { suitDeck } from './cards.ts';
import type { GameContext, RobotMove } from './game.ts';

const TRICK_MS = 2_200;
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
export class HeartsGame extends CardGame {
  private trick: { seat: number; card: SuitCard }[] = [];
  private isBroken = false;
  private isShowing = false;

  constructor(context: GameContext, now: number) {
    super(context);
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step) return;
    if (this.isShowing || !this.isTurnOf(playerId)) return;
    if (!this.options().includes(action.option)) return;
    this.noteMove(playerId);
    this.play(action.option, now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.isShowing || !this.isTurnOf(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 800, 1_300),
      action: () => ({ type: 'choose', round: this.step, option: this.suggest() }),
    };
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.isOver) this.nextRound(now);
    else if (this.isShowing) this.collect(now);
    else {
      this.noteMiss(this.current.id);
      this.play(this.suggest(), now);
    }
  }

  override view(viewer: string | null, now: number): HeartsView {
    const common = this.common('hearts', viewer, now);
    const isYours = viewer !== null && !this.isShowing && this.isTurnOf(viewer);
    return {
      ...common,
      phase: this.isOver ? 'reveal' : this.isShowing ? 'trick' : 'playing',
      turn: this.isShowing ? null : common.turn,
      trick: this.trick.map(({ seat, card }) => ({ playerId: this.seats[seat]!.id, card })),
      takerId: this.isShowing ? this.seats[this.taker()]!.id : null,
      options: isYours ? this.options() : [],
    };
  }

  private get led(): number | null {
    return this.trick[0]?.card.suit ?? null;
  }

  private options(): number[] {
    return heartsOptions(this.current.hand, this.led, this.isBroken);
  }

  /** Quem está levando a vaza: a maior carta do naipe que abriu. */
  private taker(): number {
    const inSuit = this.trick.filter(({ card }) => card.suit === this.led);
    return inSuit.reduce((best, item) => (item.card.rank > best.card.rank ? item : best)).seat;
  }

  private play(option: number, now: number): void {
    const [card] = this.current.hand.splice(option, 1);
    this.trick.push({ seat: this.turn, card: card! });
    if (card!.suit === HEARTS) this.isBroken = true;
    if (this.trick.length < this.seats.length)
      return this.openSeat((this.turn + 1) % this.seats.length, now);
    this.isShowing = true;
    this.step++;
    this.deadline = now + TRICK_MS;
  }

  private collect(now: number): void {
    const winner = this.taker();
    const seat = this.seats[winner]!;
    seat.score! += this.trick.reduce((sum, { card }) => sum + penaltyOf(card), 0);
    this.trick = [];
    this.isShowing = false;
    if (seat.hand.length) this.openSeat(winner, now);
    else this.finish(now);
  }

  private finish(now: number): void {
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
    this.trick = [];
    this.isBroken = false;
    this.isShowing = false;
    this.openSeat(this.round % this.seats.length, now);
  }

  /** Foge da vaza com a maior carta que ainda perde, e se livra das piores quando falta o naipe. */
  private suggest(): number {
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
