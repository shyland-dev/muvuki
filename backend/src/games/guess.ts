import type { GameAction, GuessView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';
import { QUESTIONS, type Question } from './guess-questions.ts';

const REVEAL_MS = 9_000;

export class GuessGame extends Game {
  private readonly questions: Question[];
  private round = 0;
  private phase: GuessView['phase'] = 'answering';
  private guesses = new Map<string, number>();
  private result: GuessView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.questions = context.draw(QUESTIONS, this.rounds);
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'guess' || this.phase !== 'answering') return;
    if (this.guesses.get(playerId) === action.value) return;
    this.guesses.set(playerId, action.value);
    this.register(playerId, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'answering' || this.guesses.has(id)) return null;
    const { answer, tolerance } = this.question;
    const error = tolerance * (1 - skill) * 2 * (this.context.random() * 2 - 1);
    return {
      key: `${this.round}`,
      delayMs: Math.min(this.think(skill, 3_000, 8_000), this.answerMs * 0.8),
      action: () => ({ type: 'guess', value: Math.round(answer + error) }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'answering' && this.everyoneIn(this.guesses)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'answering') {
      this.result = this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) {
      this.finished = true;
    } else {
      this.round++;
      this.phase = 'answering';
      this.guesses = new Map();
      this.result = null;
      this.openAnswers(now);
      this.deadline = now + this.answerMs;
    }
  }

  override view(viewer: string | null, now: number): GuessView {
    const participating = this.isPlaying(viewer);
    const [question, unit] = this.question.text[this.context.language];
    return {
      id: 'guess',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      question,
      unit,
      answered: [...this.guesses.keys()],
      yourGuess: participating ? (this.guesses.get(viewer) ?? null) : null,
      result: this.result,
    };
  }

  private get question(): Question {
    return this.questions[this.round]!;
  }

  private grade(): GuessView['result'] {
    const { answer, tolerance } = this.question;
    const errors = new Map([...this.guesses].map(([id, guess]) => [id, Math.abs(guess - answer)]));
    const best = Math.min(...errors.values());
    // O bônus é de quem chegou mais perto. Se mais de um chegou, decide quem enviou antes.
    const bonuses = this.speedBonus((id) => errors.get(id) === best);
    const entries = this.context.players.map((playerId) => {
      const error = errors.get(playerId);
      if (error === undefined) {
        this.tally.add(playerId, 'accuracy', 0);
        return { playerId, guess: null, timeMs: null, points: 0 };
      }
      const accuracy = Math.round(100 * Math.max(0, 1 - error / tolerance));
      this.tally.add(playerId, 'accuracy', accuracy);
      if (error === best) this.tally.add(playerId, 'closest', 1);
      const closest = bonuses.get(playerId) ?? 0;
      const points = this.awardParts(playerId, { accuracy, closest });
      return {
        playerId,
        guess: this.guesses.get(playerId)!,
        timeMs: this.timeOf(playerId),
        points,
      };
    });
    return { answer, entries: entries.sort((a, b) => b.points - a.points) };
  }
}
