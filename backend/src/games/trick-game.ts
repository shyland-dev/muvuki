import type { GameAction, HeartsView, SuitCard } from '@muvuki/shared';
import { CardGame } from './card-game.ts';
import type { RobotMove } from './game.ts';

const TRICK_MS = 2_800;

/** Jogos de vaza: uma carta de cada um, e a mais forte leva todas. */
export abstract class TrickGame extends CardGame {
  protected trick: { readonly seat: number; readonly card: SuitCard }[] = [];
  private lastTrick: HeartsView['lastTrick'] = null;
  /** A vaza completa fica à vista um instante. */
  protected isShowing = false;
  protected trumpSuit: number | null = null;

  /** Os índices das cartas que podem sair agora. */
  protected abstract options(): number[];
  protected abstract suggest(): number;
  protected abstract collect(seat: number, cards: readonly SuitCard[]): void;
  protected abstract finish(now: number): void;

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

  override settle(_now: number): void {}

  override advance(now: number): void {
    if (this.isOver) this.nextRound(now);
    else if (this.isShowing) this.endTrick(now);
    else {
      this.noteMiss(this.current.id);
      this.play(this.suggest(), now);
    }
  }

  protected get led(): number | null {
    return this.trick[0]?.card.suit ?? null;
  }

  /** `card` passa a carta que está levando a vaza. */
  protected beats(card: SuitCard, best: SuitCard): boolean {
    return card.suit === best.suit ? card.rank > best.rank : card.suit === this.trumpSuit;
  }

  protected get best() {
    return this.trick.reduce((best, item) => (this.beats(item.card, best.card) ? item : best));
  }

  protected openTrick(seat: number, now: number): void {
    this.trick = [];
    this.isShowing = false;
    this.openSeat(seat, now);
  }

  protected trickView(viewer: string | null) {
    const isYours = viewer !== null && !this.isShowing && this.isTurnOf(viewer);
    return {
      trick: this.shownTrick(),
      takerId: this.isShowing ? this.seats[this.best.seat]!.id : null,
      lastTrick: this.lastTrick,
      options: isYours ? this.options() : [],
    };
  }

  private shownTrick() {
    return this.trick.map(({ seat, card }) => ({ playerId: this.seats[seat]!.id, card }));
  }

  protected play(option: number, now: number): void {
    const [card] = this.current.hand.splice(option, 1);
    this.trick.push({ seat: this.turn, card: card! });
    if (this.trick.length < this.seats.length)
      return this.openSeat((this.turn + 1) % this.seats.length, now);
    this.isShowing = true;
    this.step++;
    this.deadline = now + TRICK_MS;
  }

  private endTrick(now: number): void {
    const { seat } = this.best;
    this.lastTrick = { takerId: this.seats[seat]!.id, cards: this.shownTrick() };
    this.collect(
      seat,
      this.trick.map(({ card }) => card),
    );
    if (this.seats[seat]!.hand.length) return this.openTrick(seat, now);
    this.trick = [];
    this.isShowing = false;
    this.lastTrick = null;
    this.finish(now);
  }
}
