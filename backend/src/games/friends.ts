import type { ChoiceView, FriendsView, GameAction } from '@muvuki/shared';
import { ActionError, Game, plain, type GameContext } from './game.ts';

const WRITING_MS = 150_000;
const REVEAL_MS = 8_000;
const CORRECT = 100;
/** Quem escreveu ganha isto se todos acertarem. */
const KNOWN = 100;

interface Question {
  readonly authorId: string;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correct: number;
}

/** Cada um escreve uma pergunta sobre si, e os outros respondem. */
export class FriendsGame extends Game {
  private readonly written = new Map<string, Question>();
  private questions: Question[] = [];
  private index = 0;
  private phase: 'writing' | ChoiceView['phase'] = 'writing';
  private readonly choices = new Map<string, number>();
  private result: ChoiceView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.deadline = now + WRITING_MS;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type === 'about' && this.phase === 'writing' && !this.written.has(playerId)) {
      const { question: prompt, right, wrong } = action;
      const options = this.shuffle([right, ...wrong]);
      if (new Set(options.map(plain)).size < options.length)
        throw new ActionError('answers_repeat');
      this.written.set(playerId, {
        authorId: playerId,
        prompt,
        options,
        correct: options.indexOf(right),
      });
      this.settle(now);
    }
    if (action.type === 'choose' && this.phase === 'answering') {
      const { authorId, options } = this.question;
      if (action.round !== this.index + 1 || playerId === authorId) return;
      if (action.option >= options.length) return;
      if (this.choices.get(playerId) === action.option) return;
      this.choices.set(playerId, action.option);
      this.register(playerId, now);
      this.settle(now);
    }
  }

  override settle(now: number): void {
    const { choices } = this;
    if (this.phase === 'writing' && this.everyoneIn(this.written)) this.advance(now);
    else if (
      this.phase === 'answering' &&
      this.everyoneIn({ has: (id) => id === this.question.authorId || choices.has(id) })
    )
      this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'answering') {
      this.result = this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
      return;
    }
    if (this.phase === 'writing') this.questions = this.shuffle([...this.written.values()]);
    else this.index++;
    if (this.index >= this.questions.length) {
      // Ninguém escreveu, ou foi a última.
      this.index = Math.max(0, this.questions.length - 1);
      this.finished = true;
      return;
    }
    this.phase = 'answering';
    this.choices.clear();
    this.result = null;
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }

  override view(viewer: string | null, now: number): FriendsView | ChoiceView {
    const participating = this.isPlaying(viewer);
    const base = {
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
    };
    if (this.phase === 'writing')
      return { ...base, id: 'friends', phase: this.phase, done: [...this.written.keys()] };
    const { authorId, prompt, options } = this.question;
    return {
      ...base,
      id: 'choice',
      gameId: 'friends',
      phase: this.phase,
      round: this.index + 1,
      rounds: this.questions.length,
      prompt,
      options,
      optionsArePlayers: false,
      authorId,
      ink: null,
      answered: [...this.choices.keys()],
      yourChoice: participating ? (this.choices.get(viewer) ?? null) : null,
      result: this.result,
    };
  }

  private get question(): Question {
    return this.questions[this.index]!;
  }

  private grade(): ChoiceView['result'] {
    const { authorId, correct } = this.question;
    const isRight = (id: string) => this.choices.get(id) === correct;
    const bonuses = this.speedBonus(isRight);
    const others = this.context.players.filter((id) => id !== authorId);
    const known = others.filter(isRight).length;
    this.noteFirst(isRight);
    this.tally.add(authorId, 'known', known, others.length);
    for (const id of others) {
      this.tally.add(id, 'right', isRight(id) ? 1 : 0, 1);
      if (isRight(id)) this.tally.add(id, 'averageTime', this.timeOf(id)!);
    }
    const entries = this.context.players.map((playerId) => {
      const points = this.awardParts(
        playerId,
        playerId === authorId
          ? { known: Math.round((KNOWN * known) / others.length) }
          : { right: isRight(playerId) ? CORRECT : 0, speed: bonuses.get(playerId) ?? 0 },
      );
      const choice = this.choices.get(playerId) ?? null;
      return { playerId, choice, bet: null, streak: 0, timeMs: this.timeOf(playerId), points };
    });
    return { correct: [correct], entries: entries.sort((a, b) => b.points - a.points) };
  }
}
