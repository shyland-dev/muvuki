import { DOTS, dotBoxes, dotLines, type DotsView, type GameAction } from '@muvuki/shared';
import type { GameContext, RobotMove } from './game.ts';
import { RotationGame } from './rotation.ts';

const REVEAL_MS = 9_000;
const PER_BOX = 10;
const WIN = 50;
const SIDES = 4;

/** Pontinhos: quem fecha um quadrado fica com ele e joga de novo. */
export class DotsGame extends RotationGame {
  private phase: DotsView['phase'] = 'playing';
  /** Quem fez cada linha e quem fechou cada quadrado, pelo lugar em `players`. */
  private readonly lines: (number | null)[] = Array<null>(DOTS.lines).fill(null);
  private readonly boxes: (number | null)[] = Array<null>(DOTS.side ** 2).fill(null);
  private last: number | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.again(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing' || playerId !== this.turn) return;
    const { option: line } = action;
    if (action.round !== this.step || this.lines[line] !== null) return;
    this.noteMove();
    const owner = this.context.players.indexOf(playerId);
    this.lines[line] = owner;
    this.last = line;
    const closed = dotBoxes(line).filter((box) => this.sidesOf(box) === SIDES);
    for (const box of closed) this.boxes[box] = owner;
    if (closed.length) this.award(playerId, PER_BOX * closed.length, 'cells');
    if (!this.boxes.includes(null)) this.finish(now);
    else if (closed.length) this.again(now);
    else this.pass(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || id !== this.turn) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 800, 1_400),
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

  override view(viewer: string | null, now: number): DotsView {
    return {
      id: 'dots',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      turn: this.phase === 'reveal' ? null : this.turn,
      step: this.step,
      lines: this.lines,
      boxes: this.boxes,
      last: this.last,
      totals: this.context.players.map((playerId) => ({ playerId, count: this.countOf(playerId) })),
    };
  }

  private countOf(playerId: string): number {
    const owner = this.context.players.indexOf(playerId);
    return this.boxes.filter((box) => box === owner).length;
  }

  private sidesOf(box: number): number {
    return dotLines(box).filter((line) => this.lines[line] !== null).length;
  }

  /** Fecha o que der. Senão, evita deixar um quadrado a uma linha do fim. */
  private suggest(skill: number): number {
    const open = this.shuffle(this.lines.flatMap((owner, line) => (owner === null ? [line] : [])));
    if (!this.chance(0.4 + skill * 0.6)) return open[0]!;
    const most = (line: number) => Math.max(...dotBoxes(line).map((box) => this.sidesOf(box)));
    return (
      open.find((line) => most(line) === SIDES - 1) ??
      open.find((line) => most(line) < SIDES - 2) ??
      open[0]!
    );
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
