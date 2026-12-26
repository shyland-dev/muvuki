import type { ChoiceGameId, ChoiceView, GameAction, SuitCard } from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';

export interface ChoiceRound {
  readonly prompt: string;
  readonly options: readonly string[];
  /** Índices certos. Nulo: vence a opção mais votada. */
  readonly correct: readonly number[] | null;
  readonly ink?: number;
  readonly card?: SuitCard;
  /** Só aparece no resultado. */
  readonly nextCard?: SuitCard;
}

export interface ChoiceConfig {
  readonly id: ChoiceGameId;
  readonly answerMs: number;
  readonly revealMs: number;
  readonly optionsArePlayers?: boolean;
  readonly rounds: readonly ChoiceRound[];
}

const CORRECT = 100;

/** Base dos jogos de escolher uma opção: todos respondem ao mesmo tempo, em segredo. */
export class ChoiceGame extends Game {
  private readonly config: ChoiceConfig;
  private index = 0;
  private phase: ChoiceView['phase'] = 'answering';
  private readonly choices = new Map<string, number>();
  private result: ChoiceView['result'] = null;

  constructor(context: GameContext, now: number, config: ChoiceConfig) {
    super(context);
    this.config = config;
    this.openAnswers(now);
    this.deadline = now + config.answerMs;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'answering' || this.choices.has(playerId))
      return;
    if (action.round !== this.index + 1 || action.option >= this.round.options.length) return;
    this.choices.set(playerId, action.option);
    this.register(playerId, now);
    this.settle(now);
  }

  override settle(now: number): void {
    if (this.phase === 'answering' && this.everyoneIn(this.choices)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'answering') {
      this.result = this.grade();
      this.phase = 'reveal';
      this.deadline = now + this.config.revealMs;
    } else if (this.index + 1 === this.config.rounds.length) {
      this.finished = true;
    } else {
      this.index++;
      this.phase = 'answering';
      this.choices.clear();
      this.result = null;
      this.openAnswers(now);
      this.deadline = now + this.config.answerMs;
    }
  }

  override view(viewer: string | null, now: number): ChoiceView {
    const { prompt, options, ink, card, nextCard } = this.round;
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
      ink: ink ?? null,
      card: card ?? null,
      nextCard: this.phase === 'reveal' ? (nextCard ?? null) : null,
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
    const entries = this.context.players.map((playerId) => {
      const points = isRight(playerId) ? CORRECT + (bonuses.get(playerId) ?? 0) : 0;
      this.award(playerId, points);
      const choice = this.choices.get(playerId) ?? null;
      return { playerId, choice, timeMs: this.timeOf(playerId), points };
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
