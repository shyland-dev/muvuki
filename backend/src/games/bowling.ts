import {
  BOWLING,
  BOWLING_PINS,
  type BowlingBall,
  type BowlingView,
  type GameAction,
} from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 6_000;
const PINS = BOWLING_PINS.length;
const BALLS = 2;
const STRIKE = 30;
/** A bola nunca sai exatamente onde a mira parou. */
const SPREAD = 1;
/** Distância entre os centros da bola e do pino, e entre dois pinos, quando se tocam. */
const BALL_REACH = 6.6;
const PIN_REACH = 5.2;
/** Até onde um pino caído derruba outro. */
const PIN_SLIDE = 19;

/** Derruba os pinos que a bola toca e os que eles derrubam. `to`: onde ela cruza a linha do primeiro. */
export function knock(standing: readonly number[], from: number, to: number): number[] {
  if (Math.abs(to) > BOWLING.edge) return [];
  const up = new Set(standing);
  const fallen: number[] = [];
  const fall = (pin: number, x: number, y: number) => {
    if (!up.delete(pin)) return;
    fallen.push(pin);
    const [px, py] = BOWLING_PINS[pin]!;
    const length = Math.hypot(px - x, py - y) || 1;
    const [dx, dy] = [(px - x) / length, (py - y) / length];
    for (const other of [...up]) {
      const [ox, oy] = BOWLING_PINS[other]!;
      const along = (ox - px) * dx + (oy - py) * dy;
      const aside = Math.abs((ox - px) * dy - (oy - py) * dx);
      if (along <= 0 || along > PIN_SLIDE || aside >= PIN_REACH) continue;
      const reach = along - Math.sqrt(PIN_REACH ** 2 - aside ** 2);
      fall(other, px + dx * reach, py + dy * reach);
    }
  };
  let x = to;
  let slope = (to - from) / 60;
  for (let y = -BALL_REACH; y < 40; y += 0.5) {
    x += slope * 0.5;
    for (const pin of [...up]) {
      const [px, py] = BOWLING_PINS[pin]!;
      if (Math.hypot(px - x, py - y) >= BALL_REACH) continue;
      fall(pin, x, y);
      // Cada pino desvia um pouco a bola.
      slope -= ((px - x) / BALL_REACH) * 0.12;
    }
  }
  return fallen.sort((a, b) => a - b);
}

/** Strike vale 30; spare, 10 e a primeira bola; o resto, os pinos. */
export function frameScore(frame: readonly number[]): number {
  const [first = 0, second = 0] = frame;
  if (first === PINS) return STRIKE;
  return first + second === PINS ? PINS + first : first + second;
}

interface Seat {
  balls: BowlingBall[];
  readonly frames: number[][];
}

const pinsLeft = ({ balls }: Seat) => {
  const fallen = balls.flatMap((ball) => ball.fallen);
  return BOWLING_PINS.map((_, pin) => pin).filter((pin) => !fallen.includes(pin));
};
const isDone = (seat: Seat) => seat.balls.length === BALLS || !pinsLeft(seat).length;

export class BowlingGame extends Game {
  private round = 0;
  private phase: BowlingView['phase'] = 'throwing';
  private readonly seats: ReadonlyMap<string, Seat>;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = new Map(context.players.map((id) => [id, { balls: [], frames: [] }]));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.get(playerId);
    if (action.type !== 'dart' || this.phase !== 'throwing' || !seat) return;
    if (action.round !== this.round + 1 || isDone(seat)) return;
    const shake = (this.context.random() + this.context.random() - 1) * SPREAD;
    const limit = (value: number) => Math.max(-1, Math.min(1, value / 100));
    const from = limit(action.x) * BOWLING.side;
    const to = Math.round((from + limit(action.y) * BOWLING.side + shake) * 10) / 10;
    const fallen = knock(pinsLeft(seat), from, to);
    seat.balls.push({ from, to, fallen });
    seat.frames.at(-1)!.push(fallen.length);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.get(id);
    if (this.phase !== 'throwing' || !seat || isDone(seat)) return null;
    return {
      key: `${this.round}-${seat.balls.length}`,
      delayMs: this.think(skill, 2_200, 2_500),
      action: () => {
        // Mira no meio dos pinos que sobraram.
        const left = pinsLeft(seat).map((pin) => BOWLING_PINS[pin]![0]);
        const goal = left.reduce((sum, x) => sum + x, 0) / left.length + 2;
        const miss = (this.context.random() + this.context.random() - 1) * (1.2 - skill) * 14;
        const y = ((goal + miss) / BOWLING.side) * 100;
        return { type: 'dart', round: this.round + 1, x: 0, y: Math.max(-130, Math.min(130, y)) };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'throwing') return;
    const done = [...this.seats].filter(([, seat]) => isDone(seat));
    if (this.everyoneIn(new Set(done.map(([id]) => id)))) this.close(now);
  }

  override advance(now: number): void {
    if (this.phase === 'throwing') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): BowlingView {
    return {
      id: 'bowling',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      seats: [...this.seats].map(([playerId, { balls, frames }]) => ({
        playerId,
        balls,
        frames,
        total: frames.reduce((sum, frame) => sum + frameScore(frame), 0),
      })),
    };
  }

  private start(now: number): void {
    for (const seat of this.seats.values()) {
      seat.balls = [];
      seat.frames.push([]);
    }
    this.phase = 'throwing';
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    for (const [id, { frames }] of this.seats)
      this.award(id, frameScore(frames.at(-1)!), 'accuracy');
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
