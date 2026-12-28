import { MINES, minesAround, type GameAction, type MinesView } from '@muvuki/shared';
import type { GameContext, RobotMove } from './game.ts';
import { RotationGame } from './rotation.ts';

const REVEAL_MS = 9_000;
const PER_MINE = 10;
const WIN = 50;
const { side, count, hidden, found } = MINES;

/** Campo minado ao contrário: aqui, achar a mina é bom, e quem acha joga de novo. */
export class MinesGame extends RotationGame {
  private phase: MinesView['phase'] = 'playing';
  private readonly mines: ReadonlySet<number>;
  /** O que a mesa vê: `hidden`, o número de minas em volta ou `found` mais o lugar de quem achou. */
  private readonly cells: number[] = Array<number>(side * side).fill(hidden);
  private last: MinesView['last'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.mines = new Set(this.shuffle([...this.cells.keys()]).slice(0, count));
    this.again(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing' || playerId !== this.turn) return;
    const { option: cell } = action;
    if (action.round !== this.step || this.cells[cell] !== hidden) return;
    this.noteMove();
    this.last = { playerId, cell };
    if (!this.mines.has(cell)) {
      this.open(cell);
      this.pass(now);
      return;
    }
    this.cells[cell] = found + this.context.players.indexOf(playerId);
    this.award(playerId, PER_MINE, 'hits');
    if (this.left) this.again(now);
    else this.finish(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || id !== this.turn) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 900, 1_800),
      action: () => ({ type: 'choose', round: this.step, option: this.suggest(skill) }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'playing') this.skipAbsent(now);
  }

  override advance(now: number): void {
    if (this.phase === 'reveal') this.finished = true;
    else if (!this.skip(now)) this.finish(now);
  }

  override view(viewer: string | null, now: number): MinesView {
    const isOver = this.phase === 'reveal';
    return {
      id: 'mines',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      turn: isOver ? null : this.turn,
      step: this.step,
      cells: this.cells,
      last: this.last,
      left: this.left,
      totals: this.context.players.map((playerId) => ({ playerId, count: this.countOf(playerId) })),
    };
  }

  private get left(): number {
    return count - this.cells.filter((value) => value >= found).length;
  }

  private countOf(playerId: string): number {
    const value = found + this.context.players.indexOf(playerId);
    return this.cells.filter((cell) => cell === value).length;
  }

  /** Abre a casa e, se não houver mina por perto, as vizinhas também. */
  private open(start: number): void {
    const queue = [start];
    for (const cell of queue) {
      if (this.cells[cell] !== hidden) continue;
      const around = minesAround(cell);
      this.cells[cell] = around.filter((other) => this.mines.has(other)).length;
      if (!this.cells[cell]) queue.push(...around);
    }
  }

  /** Só usa o que está na mesa: a casa com maior chance de ter mina. */
  private suggest(skill: number): number {
    const odds = new Map<number, number>();
    this.cells.forEach((value, cell) => {
      if (value <= 0 || value >= found) return;
      const around = minesAround(cell);
      const closed = around.filter((other) => this.cells[other] === hidden);
      const left = value - around.filter((other) => this.cells[other]! >= found).length;
      for (const other of closed)
        odds.set(other, Math.max(odds.get(other) ?? 0, left / closed.length));
    });
    const open = this.shuffle([...this.cells.keys()].filter((cell) => this.cells[cell] === hidden));
    if (!odds.size || !this.chance(skill)) return open[0]!;
    return open.sort((a, b) => (odds.get(b) ?? 0) - (odds.get(a) ?? 0))[0]!;
  }

  private finish(now: number): void {
    const { players } = this.context;
    const best = Math.max(...players.map((id) => this.countOf(id)));
    for (const id of players)
      if (best && players.length > 1 && this.countOf(id) === best) this.award(id, WIN, 'win');
    this.notePlaces((id) => this.countOf(id));
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
