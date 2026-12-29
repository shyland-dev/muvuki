import {
  GOLF,
  type GameAction,
  type GolfCourse,
  type GolfRect,
  type GolfView,
} from '@muvuki/shared';
import { COURSES, flipped } from './golf-courses.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 7_000;
const SETTLE_MS = 700;
/** Pontos de quem acerta em 1, 2, 3... tacadas. */
const POINTS = [150, 120, 90, 60, 40, 20];
/** Contas por segundo: a bola anda menos que o próprio raio em cada uma. */
const RATE = 200;
const PER_SAMPLE = (GOLF.sampleMs * RATE) / 1_000;
const MAX_SPEED = 145;
const MIN_SPEED = 12;
const GRASS = 48;
const SAND = 230;
/** Mais rápida que isto, a bola passa por cima do buraco. */
const CATCH_SPEED = 95;
const BOUNCE = 0.78;
const BUMPER_BOUNCE = 1.1;
/** Lado de cada casa do mapa de distâncias que orienta os robôs. */
const CELL = 5;
const COLUMNS = GOLF.width / CELL;
const ROWS = GOLF.height / CELL;
const TRIES = 70;

type Point = readonly [number, number];

export interface Roll {
  readonly path: number[];
  readonly end: Point;
  readonly isIn: boolean;
  readonly isWet: boolean;
}

const isInside = ([left, top, width, height]: GolfRect, x: number, y: number) =>
  x >= left && x <= left + width && y >= top && y <= top + height;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const round = (value: number) => Math.round(value * 10) / 10;

/** Rola a bola até ela parar, cair no buraco ou na água. */
export function roll(course: GolfCourse, from: Point, angle: number, power: number): Roll {
  let [x, y] = from;
  const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
  let vx = Math.cos((angle * Math.PI) / 180) * speed;
  let vy = Math.sin((angle * Math.PI) / 180) * speed;
  const path = [round(x), round(y)];
  const { ball } = GOLF;
  /** Tira a bola de dentro do obstáculo e a devolve na direção contrária. */
  const bounce = (px: number, py: number, radius: number, strength: number) => {
    const distance = Math.hypot(x - px, y - py);
    if (distance >= radius || !distance) return;
    const [nx, ny] = [(x - px) / distance, (y - py) / distance];
    x = px + nx * radius;
    y = py + ny * radius;
    const toward = vx * nx + vy * ny;
    if (toward >= 0) return;
    vx -= (1 + strength) * toward * nx;
    vy -= (1 + strength) * toward * ny;
  };
  const finish = (isIn: boolean, isWet: boolean): Roll => {
    const end = isIn ? course.hole : ([round(x), round(y)] as const);
    path.push(...end);
    return { path, end, isIn, isWet };
  };
  for (let step = 1; ; step++) {
    x += vx / RATE;
    y += vy / RATE;
    if (x < ball || x > GOLF.width - ball) {
      x = clamp(x, ball, GOLF.width - ball);
      vx *= -BOUNCE;
    }
    if (y < ball || y > GOLF.height - ball) {
      y = clamp(y, ball, GOLF.height - ball);
      vy *= -BOUNCE;
    }
    for (const [left, top, width, height] of course.walls)
      bounce(clamp(x, left, left + width), clamp(y, top, top + height), ball, BOUNCE);
    for (const [px, py, radius] of course.bumpers) bounce(px, py, radius + ball, BUMPER_BOUNCE);
    const now = Math.hypot(vx, vy);
    if (now < CATCH_SPEED && Math.hypot(x - course.hole[0], y - course.hole[1]) < GOLF.hole)
      return finish(true, false);
    if (course.water.some((rect) => isInside(rect, x, y))) return finish(false, true);
    const drag = course.sand.some((rect) => isInside(rect, x, y)) ? SAND : GRASS;
    const next = now - drag / RATE;
    if (next <= 0) return finish(false, false);
    vx *= next / now;
    vy *= next / now;
    if (step % PER_SAMPLE === 0) path.push(round(x), round(y));
  }
}

/** Quantas casas faltam de cada ponto até o buraco, desviando de paredes e água. */
function distancesTo(course: GolfCourse): number[] {
  const distances = Array<number>(COLUMNS * ROWS).fill(Infinity);
  const blocks = [...course.walls, ...course.water];
  const isBlocked = (cell: number) => {
    const x = ((cell % COLUMNS) + 0.5) * CELL;
    const y = (Math.floor(cell / COLUMNS) + 0.5) * CELL;
    return blocks.some((rect) => isInside(rect, x, y));
  };
  const queue = [cellAt(course.hole)];
  distances[queue[0]!] = 0;
  for (const cell of queue)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      // prettier-ignore
      const x = (cell % COLUMNS) + dx;
      const y = Math.floor(cell / COLUMNS) + dy;
      const next = y * COLUMNS + x;
      if (x < 0 || y < 0 || x >= COLUMNS || y >= ROWS) continue;
      if (distances[next] !== Infinity || isBlocked(next)) continue;
      distances[next] = distances[cell]! + 1;
      queue.push(next);
    }
  return distances;
}

const cellAt = ([x, y]: Point) =>
  Math.min(ROWS - 1, Math.floor(y / CELL)) * COLUMNS + Math.min(COLUMNS - 1, Math.floor(x / CELL));

interface Ball {
  at: Point;
  strokes: number;
  isIn: boolean;
  path: number[];
}

export class GolfGame extends Game {
  private round = 0;
  private step = 0;
  private phase: GolfView['phase'] = 'aiming';
  private course: GolfCourse = COURSES[0]!;
  private distances: readonly number[] = [];
  private readonly courses: readonly GolfCourse[];
  private readonly balls = new Map<string, Ball>();
  private readonly putts = new Map<string, { readonly angle: number; readonly power: number }>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.courses = context.draw(COURSES, this.rounds);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'putt' || this.phase !== 'aiming' || action.round !== this.step) return;
    if (!this.isWaiting(playerId) || this.putts.has(playerId)) return;
    this.putts.set(playerId, action);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'aiming' || !this.isWaiting(id) || this.putts.has(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_500, 3_000),
      action: () => {
        const { angle, power } = this.bestPutt(this.balls.get(id)!.at);
        const slip = (this.context.random() - 0.5) * (1 - skill) * 24;
        return { type: 'putt', round: this.step, angle: (angle + slip + 360) % 360, power };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'aiming') return;
    const active = this.context.players.filter((id) => this.context.isActive(id));
    if (active.length && active.every((id) => !this.isWaiting(id) || this.putts.has(id)))
      this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'aiming') this.putt(now);
    else if (this.phase === 'rolling') {
      if (this.canGoOn) this.open(now);
      else this.close(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): GolfView {
    return {
      id: 'golf',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      course: this.course,
      balls: [...this.balls].map(([playerId, { at, strokes, isIn, path }]) => ({
        playerId,
        x: at[0],
        y: at[1],
        strokes,
        isIn,
        path: this.phase === 'rolling' ? path : [],
      })),
      ready: [...this.putts.keys()],
    };
  }

  /** Ainda tem tacadas neste buraco. */
  private isWaiting(id: string): boolean {
    const ball = this.balls.get(id);
    return !!ball && !ball.isIn && ball.strokes < GOLF.strokes;
  }

  /** Quem caiu não segura o buraco dos que já terminaram. */
  private get canGoOn(): boolean {
    const { players, isActive } = this.context;
    const isEmpty = !players.some((id) => isActive(id));
    return players.some((id) => this.isWaiting(id) && (isEmpty || isActive(id)));
  }

  /** Quem não tacou a tempo gasta a tacada. */
  private putt(now: number): void {
    let longest = 0;
    for (const id of this.context.players) {
      const ball = this.balls.get(id)!;
      ball.path = [];
      if (!this.isWaiting(id)) continue;
      ball.strokes++;
      const putt = this.putts.get(id);
      if (!putt) continue;
      const { path, end, isIn, isWet } = roll(this.course, ball.at, putt.angle, putt.power);
      ball.path = path;
      ball.isIn = isIn;
      longest = Math.max(longest, path.length / 2);
      // Na água, a bola volta para onde estava e custa mais uma tacada.
      if (isWet) ball.strokes = Math.min(GOLF.strokes, ball.strokes + 1);
      else ball.at = end;
    }
    this.phase = 'rolling';
    this.step++;
    this.deadline = now + longest * GOLF.sampleMs + SETTLE_MS;
  }

  private open(now: number): void {
    this.putts.clear();
    this.phase = 'aiming';
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    for (const [id, { isIn, strokes }] of this.balls) {
      if (isIn) this.award(id, POINTS[strokes - 1]!, 'right');
      this.tally.add(id, 'right', isIn ? 1 : 0, 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.step++;
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    const course = this.courses[this.round % this.courses.length]!;
    this.course = this.chance(0.5) ? flipped(course) : course;
    this.distances = distancesTo(this.course);
    for (const id of this.context.players)
      this.balls.set(id, { at: this.course.start, strokes: 0, isIn: false, path: [] });
    this.open(now);
  }

  /** Sorteia tacadas e fica com a que acerta ou deixa a bola mais perto. */
  private bestPutt(from: Point): { angle: number; power: number } {
    const [holeX, holeY] = this.course.hole;
    const direct = (Math.atan2(holeY - from[1], holeX - from[0]) * 180) / Math.PI;
    let best = { angle: 0, power: 0.5 };
    let nearest = Infinity;
    for (let index = 0; index < TRIES; index++) {
      const isDirect = index < 10;
      const angle = isDirect ? (direct + 360) % 360 : this.context.random() * 360;
      const power = isDirect ? (index + 1) / 10 : 0.15 + this.context.random() * 0.85;
      const { end, isIn, isWet } = roll(this.course, from, angle, power);
      if (isIn) return { angle, power };
      const distance = isWet ? Infinity : this.distances[cellAt(end)]!;
      if (distance < nearest) {
        nearest = distance;
        best = { angle, power };
      }
    }
    return best;
  }
}
