import { PEGS, PEG_CELLS, type GameAction, type PegsView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 8_000;
const SIDE = PEGS.side;
const CENTER = 24;
/** Pontos por pinos que sobraram, a partir de um. */
const PRIZES = [100, 70, 50, 35, 20, 10, 5];

const cellsOf = (...rows: string[]) =>
  [...rows.join('')].flatMap((mark, cell) => (mark === 'o' ? [cell] : []));
/** Do mais fácil ao inteiro. Todos têm como acabar com um pino só, no meio. */
export const PEG_BOARDS: readonly (readonly number[])[] = [
  cellsOf('.......', '...o...', '...o...', '.ooooo.', '...o...', '...o...', '.......'),
  cellsOf('.......', '...o...', '..ooo..', '.ooooo.', 'ooooooo', '.......', '.......'),
  PEG_CELLS.filter((cell) => cell !== CENTER),
];

/** Os pulos possíveis, como `saída * 49 + chegada`. */
export function pegSteps(cells: ReadonlySet<number>): number[] {
  return PEG_CELLS.filter((cell) => cells.has(cell)).flatMap((from) =>
    (
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const
    ).flatMap(([dx, dy]) => {
      const [x, y] = [(from % SIDE) + dx * 2, Math.floor(from / SIDE) + dy * 2];
      const to = y * SIDE + x;
      if (x < 0 || x >= SIDE || !PEG_CELLS.includes(to) || cells.has(to)) return [];
      return cells.has((from + to) / 2) ? [from * 49 + to] : [];
    }),
  );
}

export function jump(cells: ReadonlySet<number>, step: number): Set<number> {
  const [from, to] = [Math.floor(step / 49), step % 49];
  const next = new Set(cells);
  next.delete(from);
  next.delete((from + to) / 2);
  return next.add(to);
}

interface Seat {
  cells: ReadonlySet<number>;
  past: ReadonlySet<number>[];
  isDone: boolean;
  points: number | null;
  /** Muda a cada jogada, também ao desfazer. */
  step: number;
}

export class PegsGame extends Game {
  private round = 0;
  private phase: PegsView['phase'] = 'playing';
  private readonly seats: ReadonlyMap<string, Seat>;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = new Map(
      context.players.map((id) => [
        id,
        { cells: new Set(), past: [], isDone: false, points: null, step: 0 },
      ]),
    );
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.get(playerId);
    if (action.type !== 'choose' || this.phase !== 'playing' || !seat || seat.isDone) return;
    if (action.round !== seat.step) return;
    if (action.option === PEGS.done) seat.isDone = true;
    else if (action.option === PEGS.undo) {
      if (!seat.past.length) return;
      seat.cells = seat.past.pop()!;
    } else {
      const step = pegSteps(seat.cells)[action.option];
      if (step === undefined) return;
      seat.past.push(seat.cells);
      seat.cells = jump(seat.cells, step);
      seat.isDone = seat.cells.size === 1;
    }
    seat.step++;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.get(id);
    if (this.phase !== 'playing' || !seat || seat.isDone) return null;
    return {
      key: `${this.round}-${seat.step}`,
      delayMs: this.think(skill, 900, 1_800),
      action: () => {
        // Prefere o pulo que deixa mais pulos.
        const rates = pegSteps(seat.cells).map(
          (step) =>
            pegSteps(jump(seat.cells, step)).length + this.context.random() * (1.2 - skill) * 6,
        );
        const option = rates.length ? rates.indexOf(Math.max(...rates)) : PEGS.done;
        return { type: 'choose', round: seat.step, option };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    const done = [...this.seats].filter(([, { isDone }]) => isDone);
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

  override view(viewer: string | null, now: number): PegsView {
    const own = this.phase === 'playing' ? this.seats.get(viewer ?? '') : undefined;
    return {
      id: 'pegs',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      seats: [...this.seats].map(([playerId, { cells, isDone, points }]) => ({
        playerId,
        cells: [...cells],
        isDone,
        points,
      })),
      yourSteps: own && !own.isDone ? pegSteps(own.cells) : [],
      yourStep: own?.step ?? 0,
      canUndo: !!own && !own.isDone && own.past.length > 0,
    };
  }

  private start(now: number): void {
    const cells = new Set(PEG_BOARDS[this.round % PEG_BOARDS.length]);
    for (const seat of this.seats.values()) {
      seat.cells = cells;
      seat.past = [];
      seat.isDone = false;
      seat.points = null;
      seat.step++;
    }
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
  }

  /** Quem nem mexeu não pontua, por poucos pinos que o tabuleiro tenha. */
  private close(now: number): void {
    for (const [id, seat] of this.seats) {
      seat.points = seat.past.length ? (PRIZES[seat.cells.size - 1] ?? 0) : 0;
      this.award(id, seat.points, 'accuracy');
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
