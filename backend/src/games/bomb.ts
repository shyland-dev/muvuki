import type { BombView, GameAction } from '@muvuki/shared';
import type { ChoiceRound } from './choice.ts';
import { mathRound, oddRound } from './choice-games.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const FUSE_MIN_MS = 15_000;
const FUSE_SPREAD_MS = 20_000;
const REVEAL_MS = 6_000;
/** Quem erra espera: sem isso, tocar sem pensar passaria a bomba. */
const LOCK_MS = 1_500;
const SURVIVED = 50;
const PER_ANSWER = 10;

/** Quem está com a bomba responde para passá-la adiante. Ninguém sabe quando ela explode. */
export class BombGame extends Game {
  private round = 0;
  private phase: BombView['phase'] = 'playing';
  private holder: string;
  /** Conta as perguntas da partida, para uma resposta atrasada não valer na seguinte. */
  private step = 0;
  private lockedUntil = 0;
  private question!: ChoiceRound;
  private last: BombView['last'] = null;
  private roundPoints = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.holder = this.shuffle(context.players)[0]!;
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing' || playerId !== this.holder) return;
    if (now < this.lockedUntil) return;
    if (action.round !== this.step || action.option >= this.question.options.length) return;
    const right = this.question.correct!.includes(action.option);
    this.last = { playerId, right };
    if (right) {
      this.roundPoints.set(playerId, this.roundPoints.get(playerId)! + PER_ANSWER);
      this.tally.add(playerId, 'passed', 1);
      this.pass();
    } else this.lockedUntil = now + LOCK_MS;
    this.ask();
    this.settle();
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || id !== this.holder) return null;
    const { options, correct } = this.question;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, LOCK_MS + 300, 4_000),
      action: () => ({
        type: 'choose',
        round: this.step,
        option: this.pick(options.length, correct!, skill),
      }),
    };
  }

  override settle(): void {
    const { players, isActive } = this.context;
    if (this.phase === 'playing' && !isActive(this.holder) && players.some(isActive)) {
      this.pass();
      this.ask();
    }
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      for (const id of this.context.players) {
        const points =
          id === this.holder
            ? 0
            : this.awardParts(id, { right: this.roundPoints.get(id)!, survived: SURVIVED });
        this.roundPoints.set(id, points);
        this.tally.add(id, 'survived', id === this.holder ? 0 : 1, 1);
      }
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) {
      this.finished = true;
    } else {
      this.round++;
      this.pass();
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): BombView {
    const revealed = this.phase === 'reveal';
    return {
      id: 'bomb',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // Durante a rodada o tempo é segredo.
      remainingMs: revealed ? this.remaining(now) : null,
      round: this.round + 1,
      rounds: this.rounds,
      holder: this.holder,
      step: this.step,
      lockedMs: Math.max(0, this.lockedUntil - now),
      prompt: this.question.prompt,
      options: this.question.options,
      last: this.last,
      entries: revealed
        ? this.context.players
            .map((playerId) => ({ playerId, points: this.roundPoints.get(playerId)! }))
            .sort((a, b) => b.points - a.points)
        : null,
    };
  }

  private start(now: number): void {
    this.phase = 'playing';
    this.last = null;
    this.roundPoints = new Map(this.context.players.map((id) => [id, 0]));
    this.ask();
    this.deadline = now + FUSE_MIN_MS + Math.floor(this.context.random() * FUSE_SPREAD_MS);
  }

  private ask(): void {
    this.step++;
    this.question =
      this.context.random() < 0.5 ? mathRound(this.context, 1) : oddRound(this.context);
  }

  private pass(): void {
    this.lockedUntil = 0;
    const { players, isActive } = this.context;
    const start = players.indexOf(this.holder);
    const order = players.map((_, index) => players[(start + index + 1) % players.length]!);
    this.holder = order.find(isActive) ?? order[0]!;
  }
}
