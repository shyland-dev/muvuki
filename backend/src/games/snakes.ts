import { SNAKES, type GameAction, type SnakesView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const { width, height } = SNAKES;
const READY_MS = 4_000;
const REVEAL_MS = 7_000;
const FIRST_TICK_MS = 420;
const LAST_TICK_MS = 240;
/** A cada passo, o seguinte fica um pouco mais curto. */
const FASTER = 1.2;
const FIRST = 100;
/** Quantas viradas cabem na fila entre um passo e outro. */
const QUEUE = 2;
/** Até onde um robô olha para saber se vai ficar preso. */
const SIGHT = 60;
/** Cima, direita, baixo e esquerda. */
const MOVES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

interface Snake {
  readonly id: string;
  /** As casas do corpo. A última é a cabeça. */
  cells: number[];
  heading: number;
  turns: number[];
  place: number | null;
}

/** A casa vizinha. Nula: fora da arena. */
function next(cell: number, heading: number): number | null {
  const [dx, dy] = MOVES[heading]!;
  const [x, y] = [(cell % width) + dx, Math.floor(cell / width) + dy];
  return x < 0 || y < 0 || x >= width || y >= height ? null : y * width + x;
}

/** Só o começo, as curvas e a cabeça: é o que basta para desenhar. */
function cornersOf(cells: readonly number[]): number[] {
  return cells.filter(
    (cell, index) =>
      index === 0 ||
      index === cells.length - 1 ||
      cell - cells[index - 1]! !== cells[index + 1]! - cell,
  );
}

/** Todas as cobras andam e crescem ao mesmo tempo. Bateu, saiu. */
export class SnakesGame extends Game {
  private round = 0;
  private tick = 0;
  private phase: SnakesView['phase'] = 'waiting';
  private snakes: Snake[] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.build(now);
  }

  override act(playerId: string, action: GameAction): 'silent' {
    const snake = this.snakes.find(({ id }) => id === playerId);
    if (action.type !== 'choose' || action.round !== this.round + 1) return 'silent';
    if (!snake || snake.place !== null || this.phase === 'reveal') return 'silent';
    if (action.option >= MOVES.length || snake.turns.length >= QUEUE) return 'silent';
    const heading = snake.turns.at(-1) ?? snake.heading;
    // Só vira para os lados: a cobra não volta por cima dela mesma.
    if (action.option % 2 !== heading % 2) snake.turns.push(action.option);
    return 'silent';
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const snake = this.snakes.find((item) => item.id === id);
    if (this.phase !== 'moving' || !snake || snake.place !== null) return null;
    return {
      key: `${this.round}-${this.tick}`,
      delayMs: 40 + Math.floor(this.context.random() * 100),
      action: () => ({
        type: 'choose',
        round: this.round + 1,
        option: this.suggest(snake, skill),
      }),
    };
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'reveal') {
      if (this.round + 1 === this.rounds) this.finished = true;
      else {
        this.round++;
        this.build(now);
      }
      return;
    }
    if (this.phase === 'waiting') this.phase = 'moving';
    this.move();
    if (this.alive.length > 1) {
      this.tick++;
      this.deadline = now + Math.max(LAST_TICK_MS, FIRST_TICK_MS - this.tick * FASTER);
    } else this.close(now);
  }

  override view(viewer: string | null, now: number): SnakesView {
    return {
      id: 'snakes',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.phase === 'moving' ? null : this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      snakes: this.snakes.map(({ id, cells, heading, place }) => ({
        playerId: id,
        path: cornersOf(cells),
        heading,
        place,
      })),
    };
  }

  private get alive(): Snake[] {
    return this.snakes.filter(({ place }) => place === null);
  }

  private get taken(): Set<number> {
    return new Set(this.alive.flatMap(({ cells }) => cells));
  }

  private build(now: number): void {
    const { players } = this.context;
    const columns = Math.min(4, players.length);
    const rows = Math.ceil(players.length / columns);
    this.snakes = this.shuffle(players).map((id, index) => {
      const x = Math.floor((((index % columns) + 0.5) * width) / columns);
      const y = Math.floor(((Math.floor(index / columns) + 0.5) * height) / rows);
      // Para o lado com mais espaço.
      const heading = x < width / 2 ? 1 : 3;
      const cell = y * width + x;
      return { id, cells: [cell - MOVES[heading]![0], cell], heading, turns: [], place: null };
    });
    this.phase = 'waiting';
    this.deadline = now + READY_MS;
  }

  private move(): void {
    const { alive } = this;
    const heads = alive.map((snake) => {
      snake.heading = snake.turns.shift() ?? snake.heading;
      return next(snake.cells.at(-1)!, snake.heading);
    });
    const { taken } = this;
    const out = alive.filter((_, index) => {
      const head = heads[index];
      // Duas cabeças na mesma casa: as duas saem.
      return head == null || taken.has(head) || heads.indexOf(head) !== heads.lastIndexOf(head);
    });
    alive.forEach((snake, index) => {
      if (out.includes(snake)) snake.place = alive.length - out.length + 1;
      else snake.cells.push(heads[index]!);
    });
  }

  /** O lado com mais espaço livre. Os robôs mais fracos às vezes viram à toa. */
  private suggest(snake: Snake, skill: number): number {
    const { taken } = this;
    const head = snake.cells.at(-1)!;
    const rate = (heading: number) => {
      const start = next(head, heading);
      if (start === null || taken.has(start)) return -1;
      const seen = new Set([start]);
      for (const cell of seen) {
        if (seen.size >= SIGHT) break;
        for (const side of MOVES.keys()) {
          const other = next(cell, side);
          if (other !== null && !taken.has(other)) seen.add(other);
        }
      }
      return seen.size;
    };
    const sides = this.shuffle([(snake.heading + 1) % 4, (snake.heading + 3) % 4]);
    const free = [snake.heading, ...sides].map((heading) => ({ heading, space: rate(heading) }));
    if (this.chance((1.1 - skill) * 0.12)) {
      const side = free.slice(1).find(({ space }) => space > 0);
      if (side) return side.heading;
    }
    return free.reduce((best, item) => (item.space > best.space ? item : best)).heading;
  }

  private close(now: number): void {
    const last = this.snakes.length - 1;
    for (const snake of this.snakes) {
      snake.place ??= 1;
      const points = Math.round((FIRST * (last + 1 - snake.place)) / last);
      this.award(snake.id, points, snake.place === 1 ? 'win' : 'place');
      this.tally.add(snake.id, 'place', snake.place);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
