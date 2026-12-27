import { LIAR, type GameAction, type LiarBid, type LiarView } from '@muvuki/shared';
import type { GameContext, RobotMove } from './game.ts';
import { TurnGame } from './turns.ts';

const REVEAL_MS = 10_000;
const WIN = 100;
const SAFE = 50;
const DICE = 5;
/** Com muita gente, cinco dados para cada um dariam números grandes demais. */
const CROWD = 6;
const CROWD_DICE = 3;

interface Seat {
  readonly id: string;
  count: number;
  dice: number[];
  bid: LiarBid | null;
}

/** O 1 vale por qualquer número. */
export const countFace = (dice: readonly number[], face: number) =>
  dice.filter((die) => die === face || die === 1).length;
export const isHigher = (bid: Omit<LiarBid, 'playerId'>, other: Omit<LiarBid, 'playerId'> | null) =>
  !other || bid.count > other.count || (bid.count === other.count && bid.face > other.face);

/** Mentiroso: cada um vê só os seus dados e aposta quantos há na mesa inteira. */
export class LiarGame extends TurnGame {
  private phase: LiarView['phase'] = 'playing';
  private readonly seats: readonly Seat[];
  private turn = 0;
  private bid: LiarBid | null = null;
  private result: LiarView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    const count = context.players.length > CROWD ? CROWD_DICE : DICE;
    this.seats = this.shuffle(context.players).map((id) => ({ id, count, dice: [], bid: null }));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step) return;
    if (this.phase !== 'playing' || this.current.id !== playerId) return;
    if (!this.choose(action.option, now)) return;
    this.noteMove(playerId);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.current.id !== id) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_500, 2_500),
      action: () => ({ type: 'choose', round: this.step, option: this.suggest(skill) }),
    };
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'playing') {
      this.noteMiss(this.current.id);
      this.choose(this.suggest(0.5), now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): LiarView {
    return {
      id: 'liar',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      seats: this.seats.map(({ id, count, dice, bid }) => ({
        playerId: id,
        count,
        dice: this.phase === 'reveal' ? dice : null,
        bid,
      })),
      turn: this.phase === 'playing' ? this.current.id : null,
      bid: this.bid,
      total: this.total,
      result: this.result,
      yourDice: this.seats.find(({ id }) => id === viewer)?.dice ?? [],
    };
  }

  private get current(): Seat {
    return this.seats[this.turn]!;
  }

  private get total(): number {
    return this.seats.reduce((sum, { dice }) => sum + dice.length, 0);
  }

  /** Faz a jogada, se ela valer. */
  private choose(option: number, now: number): boolean {
    if (option === LIAR.doubt) {
      if (!this.bid) return false;
      this.doubt(this.bid, now);
      return true;
    }
    const bid = {
      playerId: this.current.id,
      count: Math.floor(option / 5) + 1,
      face: (option % 5) + 2,
    };
    if (bid.count > Math.min(LIAR.max, this.total) || !isHigher(bid, this.bid)) return false;
    this.bid = bid;
    this.current.bid = bid;
    this.turn = (this.turn + 1) % this.seats.length;
    this.openTurn(this.current.id, now);
    return true;
  }

  private doubt(bid: LiarBid, now: number): void {
    const dice = this.seats.flatMap((seat) => seat.dice);
    const count = countFace(dice, bid.face);
    const doubterId = this.current.id;
    const isTrue = count >= bid.count;
    const winnerId = isTrue ? bid.playerId : doubterId;
    const loserId = isTrue ? doubterId : bid.playerId;
    this.result = { count, doubterId, winnerId, loserId };
    for (const { id } of this.seats) {
      if (id === winnerId) this.award(id, WIN, 'win');
      else if (id !== loserId) this.award(id, SAFE, 'survived');
    }
    this.tally.add(winnerId, 'duels', 1, 1);
    this.tally.add(loserId, 'duels', 0, 1);
    this.endRound();
    this.phase = 'reveal';
    this.step++;
    this.deadline = now + REVEAL_MS;
  }

  /** Quem perdeu a dúvida fica com um dado a menos, sabe menos da mesa e começa a rodada. */
  private start(now: number): void {
    const loser = this.seats.findIndex(({ id }) => id === this.result?.loserId);
    if (loser >= 0) {
      this.seats[loser]!.count = Math.max(1, this.seats[loser]!.count - 1);
      this.turn = loser;
    }
    for (const seat of this.seats) {
      seat.bid = null;
      seat.dice = Array.from(
        { length: seat.count },
        () => Math.floor(this.context.random() * 6) + 1,
      ).sort((a, b) => a - b);
    }
    this.bid = null;
    this.result = null;
    this.phase = 'playing';
    this.openTurn(this.current.id, now);
  }

  /** Conta os próprios dados e espera um terço dos outros. Duvida quando a aposta passa disso. */
  private suggest(skill: number): number {
    const { dice } = this.current;
    const { bid } = this;
    const others = this.total - dice.length;
    const expected = (face: number) => countFace(dice, face) + others / 3;
    const top = Math.min(LIAR.max, this.total);
    const nerve = Math.sqrt(others) * 0.35 * (0.6 + this.context.random() * (1.4 - skill));
    if (bid && bid.count > expected(bid.face) + nerve) return LIAR.doubt;
    const bids = [2, 3, 4, 5, 6].flatMap((face) => {
      const low = bid ? bid.count + (face > bid.face ? 0 : 1) : Math.floor(expected(face) * 0.6);
      const count = Math.max(1, low + (this.chance(0.25) ? 1 : 0));
      return count <= top ? [{ face, count, slack: expected(face) - count }] : [];
    });
    const [best] = bids.sort((a, b) => b.slack - a.slack);
    if (!best || (bid && best.slack < -nerve * 1.6)) return LIAR.doubt;
    return (best.count - 1) * 5 + best.face - 2;
  }
}
