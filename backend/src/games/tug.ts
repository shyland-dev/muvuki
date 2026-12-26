import type { GameAction, Team, TugView } from '@muvuki/shared';
import type { ChoiceRound } from './choice.ts';
import { challengeOf, quickRound } from './choice-games.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 6_000;
/** Quem erra solta a corda por um instante. */
const LOCK_MS = 1_500;
const END = 100;
/** Força do time inteiro acertando uma vez. Dividida por jogador, times desiguais ficam justos. */
const PULL = 22;
const PER_PULL = 10;
const PER_ROUND = 100;

interface Puller {
  step: number;
  question: ChoiceRound;
  lockedUntil: number;
}

/** Dois times: cada acerto puxa a corda para o próprio lado. */
export class TugGame extends Game {
  private readonly sides: readonly [readonly string[], readonly string[]];
  private readonly pullers: Map<string, Puller>;
  private readonly wins: [number, number] = [0, 0];
  private round = 0;
  private phase: TugView['phase'] = 'pulling';
  private rope = 0;
  private winner: Team | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    const { players } = context;
    const chosen = ([0, 1] as const).map((team) =>
      players.filter((id) => context.teamOf(id) === team),
    ) as [string[], string[]];
    // Sem times, ou com todos no mesmo, a divisão é sorteada.
    const mixed = this.shuffle(players);
    this.sides = chosen.every((side) => side.length)
      ? chosen
      : [mixed.filter((_, index) => index % 2 === 0), mixed.filter((_, index) => index % 2 === 1)];
    this.pullers = new Map(
      players.map((id) => [id, { step: 1, question: quickRound(context, 0), lockedUntil: 0 }]),
    );
    this.deadline = now + this.answerMs;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const puller = this.pullers.get(playerId)!;
    if (action.type !== 'choose' || this.phase !== 'pulling') return;
    if (action.round !== puller.step || now < puller.lockedUntil) return;
    const isRight = puller.question.correct!.includes(action.option);
    this.tally.add(playerId, 'right', isRight ? 1 : 0, 1);
    puller.step++;
    puller.question = quickRound(this.context, this.round);
    if (!isRight) {
      puller.lockedUntil = now + LOCK_MS;
      return;
    }
    const team = this.teamOf(playerId);
    this.rope += ((team ? 1 : -1) * PULL) / this.sides[team].length;
    this.award(playerId, PER_PULL);
    this.tally.add(playerId, 'pulls', 1);
    if (Math.abs(this.rope) >= END - 0.01) this.advance(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'pulling') return null;
    const { step, question } = this.pullers.get(id)!;
    return {
      key: `${step}`,
      delayMs: this.think(skill, 2_200, 4_500),
      action: () => ({
        type: 'choose',
        round: step,
        option: this.pick(question.options.length, question.correct!, skill),
      }),
    };
  }

  /** Ninguém espera ninguém: a rodada acaba na ponta ou no tempo. */
  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'pulling') {
      this.rope = Math.max(-END, Math.min(END, this.rope));
      this.winner = this.rope === 0 ? null : this.rope > 0 ? 1 : 0;
      if (this.winner !== null) {
        this.wins[this.winner]++;
        for (const id of this.sides[this.winner]) this.award(id, PER_ROUND);
      }
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.phase = 'pulling';
      this.rope = 0;
      this.winner = null;
      this.deadline = now + this.answerMs;
    }
  }

  override view(viewer: string | null, now: number): TugView {
    const puller = this.isPlaying(viewer) ? this.pullers.get(viewer)! : null;
    return {
      id: 'tug',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      sides: this.sides,
      rope: Math.round(this.rope),
      wins: this.wins,
      winner: this.winner,
      step: puller?.step ?? 0,
      challenge: puller && this.phase === 'pulling' ? challengeOf(puller.question) : null,
      lockedMs: puller ? Math.max(0, puller.lockedUntil - now) : 0,
    };
  }

  private teamOf(playerId: string): Team {
    return this.sides[1].includes(playerId) ? 1 : 0;
  }
}
