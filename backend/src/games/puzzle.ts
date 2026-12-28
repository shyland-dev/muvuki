import type { GameAction, PuzzleBase } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
const SOLVED = 100;

/** Um quebra-cabeça por rodada, o mesmo para todos: quem resolve antes ganha mais. */
export abstract class PuzzleGame<
  Puzzle extends { readonly solution: readonly number[] },
> extends Game {
  protected puzzle!: Puzzle;
  protected round = 0;
  private phase: PuzzleBase['phase'] = 'playing';
  private readonly placed = new Map<string, readonly number[]>();
  private readonly solved = new Set<string>();
  /** Quem resolveu ou não tem mais o que fazer na rodada. */
  protected readonly done = new Set<string>();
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
  protected abstract count(values: readonly number[], playerId: string): number;
  /** Ver o tabuleiro dos outros no meio da rodada não ajuda a resolver o próprio. */
  protected isPublic(): boolean {
    return false;
  }
  /** As casas já preenchidas, sem entregar com o quê. Nulo quando até o lugar é segredo. */
  protected filled(_values: readonly number[], _playerId: string): readonly number[] | null {
    return null;
  }
  /** Um robô que ainda não terminou manda isto. */
  protected abstract unfinished(): readonly number[];

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'cells' || !this.accepts(playerId, action)) return;
    this.placed.set(playerId, action.values);
    if (!this.isSolved(action.values)) return;
    this.solved.add(playerId);
    this.done.add(playerId);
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
    if (this.phase === 'playing' && this.everyoneIn(this.done)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      const isRight = (id: string) => this.solved.has(id);
      const bonuses = this.speedBonus(isRight);
      this.noteAnswers(isRight);
      for (const id of this.solved) {
        const speed = bonuses.get(id) ?? 0;
        this.earned.set(id, this.awardParts(id, { right: SOLVED, speed }));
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

  protected isOpen(playerId: string): boolean {
    return this.phase === 'playing' && !this.done.has(playerId);
  }

  protected accepts(
    playerId: string,
    { round, values }: { readonly round: number; readonly values: readonly number[] },
  ): boolean {
    return round === this.round + 1 && this.isOpen(playerId) && this.fits(values);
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
        count: this.count(this.placed.get(playerId) ?? [], playerId),
        cells:
          this.phase === 'reveal' || this.isPublic() ? (this.placed.get(playerId) ?? []) : null,
        filled: this.filled(this.placed.get(playerId) ?? [], playerId),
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
    this.done.clear();
    this.earned.clear();
    this.phase = 'playing';
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }
}
