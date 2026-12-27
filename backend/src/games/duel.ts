import type { DuelView, GameAction } from '@muvuki/shared';
import type { ChoiceRound } from './choice.ts';
import { challengeOf, quickRound } from './choice-games.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const BET_MS = 10_000;
const REVEAL_MS = 6_000;
const LOCK_MS = 1_500;
const TARGET = 5;
const PER_WIN = 100;
const PER_BET = 50;

/** O lugar no duelo. */
type Seat = 0 | 1;
interface Duelist {
  step: number;
  hits: number;
  lockedUntil: number;
}
const fresh = (): Duelist => ({ step: 1, hits: 0, lockedUntil: 0 });

/** Um contra um com as mesmas perguntas. O vencedor continua, e o resto aposta. */
export class DuelGame extends Game {
  private round = 0;
  private phase: DuelView['phase'] = 'betting';
  /** Quem espera a vez. */
  private readonly queue: string[];
  private duelists: [string, string];
  private duel: [Duelist, Duelist] = [fresh(), fresh()];
  private questions: ChoiceRound[] = [];
  private readonly bets = new Map<string, Seat>();
  private winner: Seat | null = null;
  private streak = 0;

  constructor(context: GameContext, now: number) {
    super(context);
    const [first, second, ...queue] = this.shuffle(context.players);
    this.duelists = [first!, second!];
    this.queue = queue;
    this.deadline = now + BET_MS;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose') return;
    const seat = this.duelists.indexOf(playerId);
    if (this.phase === 'betting') {
      if (seat >= 0 || action.round !== this.round + 1 || action.option > 1) return;
      this.bets.set(playerId, action.option as Seat);
      this.settle(now);
      return;
    }
    if (this.phase !== 'playing' || seat < 0) return;
    const duelist = this.duel[seat as Seat];
    if (action.round !== duelist.step || now < duelist.lockedUntil) return;
    const isRight = this.question(duelist.step).correct!.includes(action.option);
    this.tally.add(playerId, 'right', isRight ? 1 : 0, 1);
    duelist.step++;
    if (!isRight) duelist.lockedUntil = now + LOCK_MS;
    else if (++duelist.hits === TARGET) this.close(seat as Seat, now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.duelists.indexOf(id);
    if (this.phase === 'betting' && seat < 0 && !this.bets.has(id))
      return {
        key: `bet-${this.round}`,
        delayMs: this.think(skill, 1_000, 3_000),
        action: () => ({
          type: 'choose',
          round: this.round + 1,
          option: this.chance(0.5) ? 0 : 1,
        }),
      };
    if (this.phase !== 'playing' || seat < 0) return null;
    const { step } = this.duel[seat as Seat];
    const { options, correct } = this.question(step);
    return {
      key: `${this.round}-${step}`,
      delayMs: this.think(skill, 2_000, 4_000),
      action: () => ({
        type: 'choose',
        round: step,
        option: this.pick(options.length, correct!, skill),
      }),
    };
  }

  /** Só as apostas esperam: o duelo acaba nos acertos ou no tempo. */
  override settle(now: number): void {
    if (this.phase !== 'betting') return;
    const waiting = this.context.players.some(
      (id) => !this.duelists.includes(id) && this.context.isActive(id) && !this.bets.has(id),
    );
    if (!waiting) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'betting') {
      this.phase = 'playing';
      this.deadline = now + this.answerMs;
    } else if (this.phase === 'playing') {
      const [first, second] = this.duel;
      this.close(first.hits === second.hits ? null : first.hits > second.hits ? 0 : 1, now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else this.next(now);
  }

  override view(viewer: string | null, now: number): DuelView {
    const seat = viewer === null ? -1 : this.duelists.indexOf(viewer);
    const duelist = seat >= 0 && this.phase === 'playing' ? this.duel[seat as Seat] : null;
    return {
      id: 'duel',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      duelists: this.duelists,
      hits: [this.duel[0].hits, this.duel[1].hits],
      target: TARGET,
      bets: [...this.bets].map(([playerId, on]) => ({
        playerId,
        on: this.phase === 'betting' ? null : on,
      })),
      yourBet: this.bets.get(viewer ?? '') ?? null,
      winner: this.winner,
      streak: this.streak,
      step: duelist?.step ?? 0,
      challenge: duelist ? challengeOf(this.question(duelist.step)) : null,
      lockedMs: duelist ? Math.max(0, duelist.lockedUntil - now) : 0,
    };
  }

  /** As perguntas são as mesmas e na mesma ordem para os dois. */
  private question(step: number): ChoiceRound {
    while (this.questions.length < step) this.questions.push(quickRound(this.context, this.round));
    return this.questions[step - 1]!;
  }

  private close(winner: Seat | null, now: number): void {
    this.winner = winner;
    if (winner !== null) {
      this.award(this.duelists[winner], PER_WIN, 'win');
      for (const [id, on] of this.bets) if (on === winner) this.award(id, PER_BET, 'crowd');
    }
    this.duelists.forEach((id, seat) => this.tally.add(id, 'duels', seat === winner ? 1 : 0, 1));
    this.streak = winner === 0 ? this.streak + 1 : winner === 1 ? 1 : 0;
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** O vencedor fica no lugar 0 e enfrenta o próximo da fila. No empate, os dois saem se houver quem entre. */
  private next(now: number): void {
    const [first, second] = this.duelists;
    const champion = this.winner === null ? null : this.duelists[this.winner];
    this.queue.push(...[first, second].filter((id) => id !== champion));
    const call = () => {
      const index = this.queue.findIndex((id) => this.context.isActive(id));
      return this.queue.splice(Math.max(index, 0), 1)[0]!;
    };
    this.duelists = [champion ?? call(), call()];
    this.round++;
    this.duel = [fresh(), fresh()];
    this.questions = [];
    this.bets.clear();
    this.winner = null;
    this.phase = 'betting';
    this.deadline = now + BET_MS;
  }
}
