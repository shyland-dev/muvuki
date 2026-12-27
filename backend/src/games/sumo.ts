import { SUMO, type BoardFrame, type GameAction, type SumoView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 7_000;
export const SUMO_FRAME_MS = 700;
const PER_PUSH = 30;
const PER_WIN = 100;
/** Com a plataforma no menor tamanho, ninguém fica fugindo para sempre. */
const EXTRA_TURNS = 3;
const STAY = 4;

/** Cada um programa três passos em segredo, e todos andam juntos. */
export class SumoGame extends Game {
  private round = 0;
  private step = 0;
  private turn = 0;
  private phase: SumoView['phase'] = 'planning';
  private readonly columns: number;
  private readonly rows: number;
  private fallen = 0;
  /** 1 se a borda caiu nesta jogada. */
  private shrunk = 0;
  /** Só quem continua na plataforma. */
  private cells = new Map<string, number>();
  private frames: BoardFrame[] = [];
  private readonly plans = new Map<string, readonly number[]>();
  private winners: string[] = [];
  private order: string[] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    const isSmall = context.players.length <= 4;
    this.columns = isSmall ? 7 : 9;
    this.rows = isSmall ? 5 : 7;
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'combo' || this.phase !== 'planning' || action.round !== this.step) return;
    if (!this.cells.has(playerId) || this.plans.has(playerId)) return;
    if (action.values.length !== SUMO.moves || action.values.some((move) => move > STAY)) return;
    this.plans.set(playerId, action.values);
    this.settle(now);
  }

  /** Os melhores correm para o meio. */
  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'planning' || !this.cells.has(id) || this.plans.has(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_500, 3_000),
      action: () => {
        let cell: number | null = this.cells.get(id)!;
        const values: number[] = [];
        while (values.length < SUMO.moves) {
          const moves = this.shuffle([0, 1, 2, 3]).filter(
            (move) => this.neighbor(cell!, move, this.falling) !== null,
          );
          const inward = moves.filter((move) => {
            const next = this.neighbor(cell!, move, this.falling)!;
            return this.distance(next) < this.distance(cell!);
          });
          const move = (this.chance(skill) ? inward[0] : undefined) ?? moves[0] ?? STAY;
          values.push(move);
          cell = this.neighbor(cell!, move, 0) ?? cell;
        }
        return { type: 'combo', round: this.step, values };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'planning') return;
    const waiting = [...this.cells.keys()].filter((id) => this.context.isActive(id));
    if (waiting.length && waiting.every((id) => this.plans.has(id))) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'planning') this.run(now);
    else if (this.phase === 'running') {
      const lastTurn = this.smallest + 1 + EXTRA_TURNS;
      if (this.cells.size <= 1 || this.turn === lastTurn) this.close(now);
      else this.open(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): SumoView {
    return {
      id: 'sumo',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      columns: this.columns,
      rows: this.rows,
      fallen: this.phase === 'planning' ? this.fallen : Math.max(0, this.fallen - this.shrunk),
      falling: this.phase === 'planning' ? this.falling : this.fallen,
      frames: this.frames,
      planned: [...this.plans.keys()],
      alive: [...this.cells.keys()],
      winners: this.winners,
    };
  }

  private get smallest(): number {
    return Math.floor((this.rows - 1) / 2);
  }

  /** A primeira jogada é de graça. Depois, uma volta da borda cai por vez. */
  private get falling(): number {
    return this.turn === 0 ? 0 : Math.min(this.smallest, this.fallen + 1);
  }

  private distance(cell: number): number {
    return (
      Math.abs((cell % this.columns) - (this.columns - 1) / 2) +
      Math.abs(Math.floor(cell / this.columns) - (this.rows - 1) / 2)
    );
  }

  private isInside(x: number, y: number, rings: number): boolean {
    return x >= rings && y >= rings && x < this.columns - rings && y < this.rows - rings;
  }

  /** Nulo: fora da plataforma. */
  private neighbor(cell: number, move: number, rings: number): number | null {
    const x = (cell % this.columns) + ([0, 1, 0, -1][move] ?? 0);
    const y = Math.floor(cell / this.columns) + ([-1, 0, 1, 0][move] ?? 0);
    return this.isInside(x, y, rings) ? y * this.columns + x : null;
  }

  private frame(): BoardFrame {
    return this.context.players.map((playerId) => ({
      playerId,
      cell: this.cells.get(playerId) ?? null,
    }));
  }

  /** Empurra quem estiver no caminho, em fila. */
  private push(id: string, move: number, pusher: string | null): void {
    const target = this.neighbor(this.cells.get(id)!, move, this.fallen);
    if (target === null) {
      this.cells.delete(id);
      if (!pusher) return;
      this.award(pusher, PER_PUSH, 'hits');
      this.tally.add(pusher, 'pushed', 1);
      return;
    }
    const other = [...this.cells].find(([, cell]) => cell === target)?.[0];
    if (other) this.push(other, move, pusher ?? id);
    this.cells.set(id, target);
  }

  private run(now: number): void {
    this.frames = [this.frame()];
    // Quem anda primeiro muda a cada jogada.
    this.order.push(this.order.shift()!);
    for (let index = 0; index < SUMO.moves; index++) {
      const before = this.cells.size;
      const standing = [...this.cells.keys()];
      for (const id of this.order) {
        const move = this.plans.get(id)?.[index] ?? STAY;
        if (move !== STAY && this.cells.has(id)) this.push(id, move, null);
      }
      this.placeFallen(standing, before);
      this.frames.push(this.frame());
    }
    const next = this.falling;
    this.shrunk = next - this.fallen;
    this.fallen = next;
    const before = this.cells.size;
    const standing = [...this.cells.keys()];
    for (const [id, cell] of [...this.cells])
      if (!this.isInside(cell % this.columns, Math.floor(cell / this.columns), next))
        this.cells.delete(id);
    this.placeFallen(standing, before);
    this.frames.push(this.frame());
    this.turn++;
    this.phase = 'running';
    this.deadline = now + this.frames.length * SUMO_FRAME_MS + 800;
  }

  /** Quem cai depois ganha mais. Se os últimos caem juntos, todos eles vencem. */
  private placeFallen(standing: readonly string[], before: number): void {
    const out = standing.filter((id) => !this.cells.has(id));
    if (out.length && !this.cells.size) this.winners = out;
    else {
      const total = this.context.players.length;
      for (const id of out)
        this.award(id, Math.round((PER_WIN * (total - before)) / total), 'survived');
    }
  }

  private open(now: number): void {
    this.step++;
    this.plans.clear();
    this.frames = [this.frame()];
    this.phase = 'planning';
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    if (this.cells.size) this.winners = [...this.cells.keys()];
    for (const id of this.winners) this.award(id, PER_WIN, 'win');
    this.endRound();
    this.frames = [this.frame()];
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** Todos começam longe da borda e separados. */
  private start(now: number): void {
    const inner = Array.from({ length: this.columns * this.rows }, (_, cell) => cell).filter(
      (cell) => {
        const [x, y] = [cell % this.columns, Math.floor(cell / this.columns)];
        return this.isInside(x, y, 1) && (x + y) % 2 === 0;
      },
    );
    const places = this.shuffle(inner);
    this.order = this.shuffle(this.context.players);
    this.cells = new Map(this.context.players.map((id, index) => [id, places[index]!]));
    this.fallen = 0;
    this.shrunk = 0;
    this.turn = 0;
    this.winners = [];
    this.open(now);
  }
}
