import { TRUTH_BETS, type ChoiceGameId, type ChoiceView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

export interface ChoiceRound {
  readonly prompt: string;
  readonly options: readonly string[];
  /** Índices certos. Nulo: vence a opção mais votada. */
  readonly correct: readonly number[] | null;
  readonly ink?: number;
}

export interface ChoiceConfig {
  readonly id: ChoiceGameId;
  readonly revealMs: number;
  readonly optionsArePlayers?: boolean;
  /** Cada um diz quanta certeza tem, e errar pode tirar pontos. */
  readonly hasBets?: boolean;
  readonly rounds: readonly ChoiceRound[];
}

const CORRECT = 100;

/** Base dos jogos de escolher uma opção: todos respondem ao mesmo tempo, em segredo. */
export class ChoiceGame extends Game {
  private readonly config: ChoiceConfig;
  private index = 0;
  private phase: ChoiceView['phase'] = 'answering';
  private readonly choices = new Map<string, number>();
  private readonly bets = new Map<string, number>();
  /** Respostas certas seguidas de cada um. */
  private readonly streaks = new Map<string, number>();
  private result: ChoiceView['result'] = null;

  constructor(context: GameContext, now: number, config: ChoiceConfig) {
    super(context);
    this.config = config;
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'answering') return;
    if (action.round !== this.index + 1 || action.option >= this.round.options.length) return;
    // O mesmo toque duas vezes não tira ninguém do lugar na fila.
    const bet = action.bet ?? 0;
    if (this.choices.get(playerId) === action.option && (this.bets.get(playerId) ?? bet) === bet)
      return;
    this.choices.set(playerId, action.option);
    if (this.config.hasBets) this.bets.set(playerId, bet);
    this.register(playerId, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'answering' || this.choices.has(id)) return null;
    const { options, correct } = this.round;
    return {
      key: `${this.index}`,
      delayMs: Math.min(this.think(skill), this.answerMs * 0.8),
      action: () => ({
        type: 'choose',
        round: this.index + 1,
        option: this.pick(options.length, correct ?? [], skill),
        bet: this.pick(TRUTH_BETS.length, [], 0),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'answering' && this.everyoneIn(this.choices)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'answering') {
      this.result = this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + this.config.revealMs;
    } else if (this.index + 1 === this.config.rounds.length) {
      this.finished = true;
    } else {
      this.index++;
      this.phase = 'answering';
      this.choices.clear();
      this.bets.clear();
      this.result = null;
      this.openAnswers(now);
      this.deadline = now + this.answerMs;
    }
  }

  override view(viewer: string | null, now: number): ChoiceView {
    const { prompt, options, ink } = this.round;
    const participating = this.isPlaying(viewer);
    return {
      id: 'choice',
      gameId: this.config.id,
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.index + 1,
      rounds: this.config.rounds.length,
      prompt,
      options,
      optionsArePlayers: this.config.optionsArePlayers ?? false,
      authorId: null,
      ink: ink ?? null,
      answered: [...this.choices.keys()],
      yourChoice: participating ? (this.choices.get(viewer) ?? null) : null,
      result: this.result,
    };
  }

  private get round(): ChoiceRound {
    return this.config.rounds[this.index]!;
  }

  private grade(): ChoiceView['result'] {
    const correct = this.round.correct ?? this.mostChosen();
    const isRight = (id: string) => correct.includes(this.choices.get(id) ?? -1);
    // Em votação não há resposta certa: chegar antes não conta.
    const bonuses = this.round.correct ? this.speedBonus(isRight) : new Map<string, number>();
    if (this.round.correct) this.noteAnswers(isRight);
    else
      for (const id of this.context.players) this.tally.add(id, 'majority', isRight(id) ? 1 : 0, 1);
    const entries = this.context.players.map((playerId) => {
      const bet = this.bets.get(playerId) ?? null;
      const { right, wrong } = bet === null ? { right: CORRECT, wrong: 0 } : TRUTH_BETS[bet]!;
      const points = this.awardParts(
        playerId,
        isRight(playerId)
          ? {
              [this.round.correct ? 'right' : 'majority']: right,
              speed: bonuses.get(playerId) ?? 0,
            }
          : { wrong },
      );
      const choice = this.choices.get(playerId) ?? null;
      const streak =
        this.round.correct && isRight(playerId) ? (this.streaks.get(playerId) ?? 0) + 1 : 0;
      this.streaks.set(playerId, streak);
      return { playerId, choice, bet, timeMs: this.timeOf(playerId), points, streak };
    });
    return { correct, entries: entries.sort((a, b) => b.points - a.points) };
  }

  private mostChosen(): number[] {
    const counts = this.round.options.map(
      (_, option) => [...this.choices.values()].filter((choice) => choice === option).length,
    );
    const top = Math.max(...counts);
    return top ? counts.flatMap((count, option) => (count === top ? [option] : [])) : [];
  }
}
