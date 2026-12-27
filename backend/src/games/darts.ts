import {
  DARTS,
  DART_RINGS,
  DART_SECTORS,
  type Dart,
  type DartsView,
  type GameAction,
} from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 7_000;
/** O dardo nunca sai exatamente onde a mira parou. */
const SPREAD = 5;

/** Quanto vale o ponto (x, y), com o centro em zero e y para baixo. */
export function scoreOf(x: number, y: number): number {
  const distance = Math.hypot(x, y);
  const { bull, center, triple, double } = DART_RINGS;
  if (distance <= bull) return 50;
  if (distance <= center) return 25;
  if (distance > double[1]) return 0;
  const turn = Math.atan2(x, -y) / (2 * Math.PI);
  const sector = DART_SECTORS[Math.round(turn * 20 + 20) % 20]!;
  if (distance >= double[0]) return sector * 2;
  return distance >= triple[0] && distance <= triple[1] ? sector * 3 : sector;
}

interface Seat {
  darts: Dart[];
  total: number;
}

export class DartsGame extends Game {
  private round = 0;
  private phase: DartsView['phase'] = 'throwing';
  private readonly seats: ReadonlyMap<string, Seat>;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = new Map(context.players.map((id) => [id, { darts: [], total: 0 }]));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.get(playerId);
    if (action.type !== 'dart' || this.phase !== 'throwing' || !seat) return;
    if (action.round !== this.round + 1 || seat.darts.length === DARTS.darts) return;
    const shake = () => (this.context.random() + this.context.random() - 1) * SPREAD;
    const x = Math.round((action.x + shake()) * 10) / 10;
    const y = Math.round((action.y + shake()) * 10) / 10;
    const score = scoreOf(x, y);
    seat.darts.push({ x, y, score });
    seat.total += score;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.get(id);
    if (this.phase !== 'throwing' || !seat || seat.darts.length === DARTS.darts) return null;
    const wobble = () => (this.context.random() + this.context.random() - 1) * (130 - skill * 90);
    return {
      key: `${this.round}-${seat.darts.length}`,
      delayMs: this.think(skill, 1_800, 2_500),
      action: () => ({ type: 'dart', round: this.round + 1, x: wobble(), y: wobble() }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'throwing') return;
    const done = [...this.seats].filter(([, { darts }]) => darts.length === DARTS.darts);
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

  override view(viewer: string | null, now: number): DartsView {
    return {
      id: 'darts',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      seats: [...this.seats].map(([playerId, { darts, total }]) => ({ playerId, darts, total })),
    };
  }

  private start(now: number): void {
    for (const seat of this.seats.values()) seat.darts = [];
    this.phase = 'throwing';
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    for (const [id, { darts }] of this.seats)
      this.award(id, darts.reduce((sum, { score }) => sum + score, 0), 'accuracy'); // prettier-ignore
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
