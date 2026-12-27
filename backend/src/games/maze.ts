import type { GameAction, MazeView } from '@muvuki/shared';
import { Game, shuffle, type GameContext } from './game.ts';

const REVEAL_MS = 6_000;
const STARS = 3;
const PER_STAR = 10;
const PER_EXIT = 100;
/** Cima, direita, baixo e esquerda. A passagem de volta está sempre duas posições adiante. */
const DIRECTIONS = [0, 1, 2, 3] as const;

export interface Maze {
  readonly width: number;
  readonly height: number;
  readonly cells: number[];
}

/** A casa vizinha, ou nulo na borda. */
export function neighbor({ width, height }: Maze, cell: number, direction: number): number | null {
  const column = (cell % width) + [0, 1, 0, -1][direction]!;
  const row = Math.floor(cell / width) + [-1, 0, 1, 0][direction]!;
  return column < 0 || row < 0 || column >= width || row >= height ? null : row * width + column;
}

/** Todas as casas ligadas entre si, com alguns atalhos. */
export function buildMaze(width: number, height: number, random: () => number): Maze {
  const maze: Maze = { width, height, cells: Array<number>(width * height).fill(0) };
  const open = (cell: number, direction: number, next: number) => {
    maze.cells[cell]! |= 1 << direction;
    maze.cells[next]! |= 1 << ((direction + 2) % 4);
  };
  const path = [0];
  const visited = new Set(path);
  while (path.length) {
    const cell = path.at(-1)!;
    const direction = shuffle(DIRECTIONS, random).find((item) => {
      const next = neighbor(maze, cell, item);
      return next !== null && !visited.has(next);
    });
    if (direction === undefined) {
      path.pop();
      continue;
    }
    const next = neighbor(maze, cell, direction)!;
    open(cell, direction, next);
    visited.add(next);
    path.push(next);
  }
  for (let count = Math.round(maze.cells.length / 12); count > 0; count--) {
    const cell = Math.floor(random() * maze.cells.length);
    const direction = Math.floor(random() * 4);
    const next = neighbor(maze, cell, direction);
    if (next !== null) open(cell, direction, next);
  }
  return maze;
}

/** Um boneco só, e cada aparelho com uma parte das direções. */
export class MazeGame extends Game {
  private round = 0;
  private phase: MazeView['phase'] = 'playing';
  private maze!: Maze;
  private position = 0;
  private stars: number[] = [];
  private won: boolean | null = null;
  private holders: string[][] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing') return;
    if (action.round !== this.round + 1 || !this.holds(playerId, action.option)) return;
    if (!(this.maze.cells[this.position]! & (1 << action.option))) return;
    this.position = neighbor(this.maze, this.position, action.option)!;
    this.tally.add(playerId, 'steps', 1);
    if (this.stars.includes(this.position)) {
      this.stars = this.stars.filter((star) => star !== this.position);
      this.awardAll(PER_STAR);
    }
    if (this.position === this.maze.cells.length - 1) this.advance(now);
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'playing') {
      this.won = this.position === this.maze.cells.length - 1;
      if (this.won) this.awardAll(PER_EXIT);
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): MazeView {
    return {
      id: 'maze',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      width: this.maze.width,
      cells: this.maze.cells,
      position: this.position,
      exit: this.maze.cells.length - 1,
      stars: this.stars,
      collected: STARS - this.stars.length,
      won: this.won,
      holders: DIRECTIONS.map((direction) =>
        this.context.players.filter((id) => this.holds(id, direction)),
      ),
    };
  }

  /** Se ninguém que tem a direção está conectado, ela passa a ser de todos. */
  private holds(playerId: string, direction: number): boolean {
    const owners = this.holders[direction];
    if (!owners) return false;
    return owners.includes(playerId) || !owners.some((id) => this.context.isActive(id));
  }

  private awardAll(points: number): void {
    for (const id of this.context.players) this.award(id, points, 'mission');
  }

  /** Cada labirinto é maior, e as direções trocam de mão. */
  private start(now: number): void {
    this.maze = buildMaze(7 + this.round * 2, 5 + this.round, this.context.random);
    this.position = 0;
    this.stars = this.shuffle([...this.maze.cells.keys()].slice(1, -1)).slice(0, STARS);
    this.won = null;
    const players = this.shuffle(this.context.players);
    const order = this.shuffle(DIRECTIONS);
    this.holders = DIRECTIONS.map(() => []);
    for (let index = 0; index < Math.max(players.length, 4); index++)
      this.holders[order[index % 4]!]!.push(players[index % players.length]!);
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
  }
}
