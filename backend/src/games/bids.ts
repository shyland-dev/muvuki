import type { BidsView, GameAction, SuitCard } from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import type { GameContext, RobotMove } from './game.ts';
import { TrickGame } from './trick-game.ts';

const FIRST_HAND = 2;
const MAX_HAND = 7;
const EXACT = 100;
const PER_TRICK = 10;
const CLOSE = 60;
const PER_MISS = 30;

/** Acertar o palpite vale mais quanto mais alto ele foi. */
export function bidPoints(bid: number, taken: number): number {
  const miss = Math.abs(bid - taken);
  return miss ? Math.max(0, CLOSE - PER_MISS * miss) : EXACT + PER_TRICK * bid;
}

/** Quem tem o naipe que abriu precisa segui-lo. */
export function followSuit(hand: readonly SuitCard[], led: number | null): number[] {
  const all = hand.map((_, index) => index);
  const fits = all.filter((index) => hand[index]!.suit === led);
  return fits.length ? fits : all;
}

/** Vazas Contadas: diga quantas vazas vai levar e leve exatamente isso. A mão cresce a cada rodada. */
export class BidsGame extends TrickGame {
  private readonly bids = new Map<string, number>();
  private isBidding = false;
  private trump: SuitCard = { rank: 2, suit: 0 };

  constructor(context: GameContext, now: number) {
    super(context);
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (!this.isBidding) return super.act(playerId, action, now);
    if (action.type !== 'choose' || action.round !== this.step) return;
    const seat = this.seats.find(({ id }) => id === playerId);
    if (!seat || this.bids.has(playerId) || action.option > seat.hand.length) return;
    this.bids.set(playerId, action.option);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (!this.isBidding) return super.robotMove(id, skill);
    if (this.bids.has(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_200, 2_500),
      action: () => ({ type: 'choose', round: this.step, option: this.guess(id, skill) }),
    };
  }

  override settle(now: number): void {
    if (this.isBidding && this.everyoneIn(this.bids)) this.closeBids(now);
  }

  override advance(now: number): void {
    if (this.isBidding) this.closeBids(now);
    else super.advance(now);
  }

  override view(viewer: string | null, now: number): BidsView {
    const common = this.common('bids', viewer, now);
    const isFree = this.isBidding || this.isShowing;
    return {
      ...common,
      ...this.trickView(this.isBidding ? null : viewer),
      phase: this.isOver
        ? 'reveal'
        : this.isBidding
          ? 'bidding'
          : this.isShowing
            ? 'trick'
            : 'playing',
      turn: isFree ? null : common.turn,
      trump: this.trump,
      // Os palpites são segredo até todos darem o seu.
      bids: [...this.bids].map(([playerId, bid]) => ({
        playerId,
        bid: this.isBidding && playerId !== viewer ? null : bid,
      })),
    };
  }

  protected override options(): number[] {
    return followSuit(this.current.hand, this.led);
  }

  protected override collect(seat: number): void {
    this.seats[seat]!.score!++;
  }

  protected override finish(now: number): void {
    const pointsOf = ({ id, score }: { id: string; score: number | null }) =>
      bidPoints(this.bids.get(id)!, score!);
    this.rank((seat) => -pointsOf(seat));
    this.close(now, pointsOf);
  }

  protected override deal(now: number): void {
    const room = Math.floor(51 / this.seats.length);
    const size = Math.min(FIRST_HAND + this.round, MAX_HAND, room);
    const rest = this.handOut(this.shuffle(suitDeck()), size, (hand) =>
      hand.sort((a, b) => a.suit - b.suit || a.rank - b.rank),
    );
    for (const seat of this.seats) seat.score = 0;
    this.trump = rest[0]!;
    this.trumpSuit = this.trump.suit;
    this.trick = [];
    this.isShowing = false;
    this.bids.clear();
    this.isBidding = true;
    this.turn = this.round % this.seats.length;
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private closeBids(now: number): void {
    for (const { id } of this.seats) if (!this.bids.has(id)) this.bids.set(id, this.guess(id, 1));
    this.isBidding = false;
    this.openTrick(this.turn, now);
  }

  /** Quantas cartas da mão parecem ganhar. Os mais fracos erram a conta. */
  private guess(id: string, skill: number): number {
    const { hand } = this.seats.find((seat) => seat.id === id)!;
    const rivals = this.seats.length - 1;
    const chance = ({ rank, suit }: SuitCard) =>
      suit === this.trumpSuit ? 0.4 + rank / 25 : (rank / 14) ** (1 + rivals);
    const sum = hand.reduce((total, card) => total + chance(card), 0);
    const slip = this.chance(skill) ? 0 : this.chance(0.5) ? 1 : -1;
    return Math.min(hand.length, Math.max(0, Math.round(sum) + slip));
  }

  /** Atrás de vazas, ganha com a menor que serve. Com o palpite completo, perde com a maior que pode. */
  protected override suggest(): number {
    const { hand, id, score } = this.current;
    const isShort = this.bids.get(id)! > score!;
    const power = (option: number) =>
      hand[option]!.rank + (hand[option]!.suit === this.trumpSuit ? 20 : 0);
    const options = this.options().sort((a, b) => power(a) - power(b));
    if (!this.trick.length) return isShort ? options.at(-1)! : options[0]!;
    const winning = options.filter((option) => this.beats(hand[option]!, this.best.card));
    if (isShort) {
      const isLast = this.trick.length === this.seats.length - 1;
      return (isLast ? winning[0] : winning.at(-1)) ?? options[0]!;
    }
    return options.filter((option) => !winning.includes(option)).at(-1) ?? options[0]!;
  }
}
