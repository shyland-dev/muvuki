import { type GameAction, type GreedSeat, type GreedView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const DICE = 6;
const REVEAL_MS = 4_000;
const FINAL_MS = 9_000;
const WIN = 50;
const STRAIGHT = 1_500;
/** Quanto vale parar com tantos dados ainda por jogar. */
const ENOUGH = [0, 150, 250, 350, 500, 800, 2_500];

/** Quanto os dados valem e quais contam: 1 e 5 sozinhos, trincas ou mais, e a sequência inteira. */
export function greedWorth(dice: readonly number[]): { points: number; kept: boolean[] } {
  const counts = [0, 1, 2, 3, 4, 5, 6].map((face) => dice.filter((die) => die === face).length);
  if (dice.length === DICE && counts.slice(1).every((count) => count === 1))
    return { points: STRAIGHT, kept: dice.map(() => true) };
  let points = 0;
  counts.forEach((count, face) => {
    if (count >= 3) points += (face === 1 ? 1_000 : face * 100) * 2 ** (count - 3);
    else if (face === 1) points += count * 100;
    else if (face === 5) points += count * 50;
  });
  return { points, kept: dice.map((die) => die === 1 || die === 5 || counts[die]! >= 3) };
}

interface Seat extends Omit<GreedSeat, 'playerId'> {
  dice: number[];
  kept: boolean[];
  pot: number;
  state: GreedSeat['state'];
  total: number;
  step: number;
}

/** Cada rolagem junta mais, e a que não vale nada leva tudo da rodada. */
export class GreedGame extends Game {
  private round = 0;
  private phase: GreedView['phase'] = 'playing';
  private readonly seats: ReadonlyMap<string, Seat>;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = new Map(
      context.players.map((id) => [
        id,
        { dice: [], kept: [], pot: 0, state: 'rolling', total: 0, step: 0 },
      ]),
    );
    this.start(now);
  }

  /** `option`: 1 joga os dados que sobraram e 0 guarda o que juntou. */
  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.get(playerId);
    if (action.type !== 'choose' || this.phase !== 'playing' || seat?.state !== 'rolling') return;
    if (action.round !== seat.step) return;
    if (action.option === 1) this.roll(seat);
    else this.stop(seat);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.get(id);
    if (this.phase !== 'playing' || seat?.state !== 'rolling') return null;
    return {
      key: `${seat.step}`,
      delayMs: this.think(skill, 1_300, 1_800),
      action: () => {
        // Os mais fracos param cedo demais ou se empolgam.
        const mood = 1 + (this.context.random() - 0.5) * (1.4 - skill);
        const isEnough = seat.pot >= ENOUGH[this.leftOf(seat)]! * mood;
        return { type: 'choose', round: seat.step, option: isEnough ? 0 : 1 };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    const done = [...this.seats].filter(([, { state }]) => state !== 'rolling');
    if (this.everyoneIn(new Set(done.map(([id]) => id)))) this.close(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): GreedView {
    return {
      id: 'greed',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      seats: [...this.seats].map(([playerId, seat]) => ({ playerId, ...seat })),
    };
  }

  /** Dados para a próxima rolagem. Se todos contaram, volta a jogar os seis. */
  private leftOf(seat: Seat): number {
    return seat.kept.filter((isKept) => !isKept).length || DICE;
  }

  private roll(seat: Seat): void {
    const count = this.leftOf(seat);
    seat.dice = Array.from({ length: count }, () => Math.floor(this.context.random() * 6) + 1);
    const { points, kept } = greedWorth(seat.dice);
    seat.kept = kept;
    seat.pot = points ? seat.pot + points : 0;
    if (!points) seat.state = 'bust';
    seat.step++;
  }

  private stop(seat: Seat): void {
    seat.total += seat.pot;
    seat.state = 'stopped';
    seat.step++;
  }

  private start(now: number): void {
    for (const seat of this.seats.values()) {
      seat.state = 'rolling';
      seat.pot = 0;
      seat.kept = [];
      this.roll(seat);
    }
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
    this.settle(now);
  }

  /** Quem não decidiu a tempo guarda o que tem. */
  private close(now: number): void {
    for (const seat of this.seats.values()) if (seat.state === 'rolling') this.stop(seat);
    this.phase = 'reveal';
    const isLast = this.round + 1 === this.rounds;
    this.deadline = now + (isLast ? FINAL_MS : REVEAL_MS);
    if (!isLast) return;
    const totals = [...this.seats.values()].map(({ total }) => total);
    const best = Math.max(...totals);
    for (const [id, { total }] of this.seats) {
      const isWin = this.seats.size > 1 && best > 0 && total === best;
      this.awardParts(id, isWin ? { dice: total / 10, win: WIN } : { dice: total / 10 });
      this.tally.add(id, 'place', totals.filter((other) => other > total).length + 1);
    }
    this.endRound();
  }
}
