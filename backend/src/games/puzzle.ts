import type { GameAction, PuzzleBase } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
const SOLVED = 100;

/** Um quebra-cabeça por rodada, o mesmo para todos: quem resolve antes ganha mais. */
export abstract class PuzzleGame<
  Puzzle extends { readonly solution: readonly number[] },
> extends Game {
  protected puzzle!: Puzzle;
  private round = 0;
  private phase: PuzzleBase['phase'] = 'playing';
  private readonly placed = new Map<string, readonly number[]>();
  private readonly solved = new Set<string>();
  private readonly earned = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  /** `round` começa em 0. */
  protected abstract create(round: number): Puzzle;
  /** Cabe no tabuleiro, certo ou não. */
  protected abstract fits(values: readonly number[]): boolean;
  protected abstract isSolved(values: readonly number[]): boolean;
  /** Quanto já foi preenchido, para os outros acompanharem. */
  protected abstract count(values: readonly number[]): number;
  /** Um robô que ainda não terminou manda isto. */
  protected abstract unfinished(): readonly number[];

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'cells' || action.round !== this.round + 1) return;
    if (this.phase !== 'playing' || this.solved.has(playerId) || !this.fits(action.values)) return;
    this.placed.set(playerId, action.values);
    if (!this.isSolved(action.values)) return;
    this.solved.add(playerId);
    this.register(playerId, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.placed.has(id)) return null;
    return {
      key: `${this.round}`,
      delayMs: this.think(skill, 25_000, 60_000),
      action: () => ({
        type: 'cells',
        round: this.round + 1,
        values: this.chance(skill) ? this.puzzle.solution : this.unfinished(),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'playing' && this.everyoneIn(this.solved)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      const isRight = (id: string) => this.solved.has(id);
      const bonuses = this.speedBonus(isRight);
      this.noteAnswers(isRight);
      for (const id of this.solved) {
        const points = SOLVED + (bonuses.get(id) ?? 0);
        this.earned.set(id, points);
        this.award(id, points);
      }
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  protected base(viewer: string | null, now: number): PuzzleBase {
    const participating = this.isPlaying(viewer);
    return {
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      boards: this.context.players.map((playerId) => ({
        playerId,
        count: this.count(this.placed.get(playerId) ?? []),
        timeMs: this.timeOf(playerId),
        points: this.phase === 'reveal' ? (this.earned.get(playerId) ?? 0) : null,
      })),
      yourCells: participating ? (this.placed.get(viewer) ?? []) : [],
      solution: this.phase === 'reveal' ? this.puzzle.solution : null,
    };
  }

  private start(now: number): void {
    this.puzzle = this.create(this.round);
    this.placed.clear();
    this.solved.clear();
    this.earned.clear();
    this.phase = 'playing';
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }
}
