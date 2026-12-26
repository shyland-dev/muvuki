import type { BluffView, GameAction } from '@muvuki/shared';
import { BLUFF_QUESTIONS, type BluffQuestion } from './bluff-questions.ts';
import { ActionError, Game, type GameContext } from './game.ts';

const REVEAL_MS = 14_000;
const FOUND_TRUTH = 100;
const FOOLED = 50;
const MIN_OPTIONS = 4;

interface Option {
  readonly text: string;
  /** Quem escreveu. Vazio na verdade e nas mentiras do banco. */
  readonly authors: string[];
}

/** Tudo em maiúsculas, para a escrita não entregar a verdade. */
const upper = (text: string) => text.toLocaleUpperCase('pt-BR');
const plain = (text: string) =>
  upper(text)
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '');

/** Cada um inventa uma resposta falsa e depois todos procuram a verdadeira. */
export class BluffGame extends Game {
  private readonly questions: BluffQuestion[];
  private round = 0;
  private phase: BluffView['phase'] = 'writing';
  private readonly lies = new Map<string, string>();
  private readonly choices = new Map<string, number>();
  private options: Option[] = [];
  private result: BluffView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.questions = context
      .draw(BLUFF_QUESTIONS, this.rounds)
      .map((question) => question[context.language]);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type === 'lie' && this.phase === 'writing' && !this.lies.has(playerId)) {
      if (!plain(action.text)) return;
      if (plain(action.text) === plain(this.truth)) throw new ActionError('lie_is_truth');
      this.lies.set(playerId, upper(action.text));
      this.settle(now);
    }
    if (action.type === 'choose' && this.phase === 'voting' && !this.choices.has(playerId)) {
      const option = this.options[action.option];
      if (action.round !== this.round + 1 || !option || option.authors.includes(playerId)) return;
      this.choices.set(playerId, action.option);
      this.register(playerId, now);
      this.settle(now);
    }
  }

  override settle(now: number): void {
    if (
      (this.phase === 'writing' && this.everyoneIn(this.lies)) ||
      (this.phase === 'voting' && this.everyoneIn(this.choices))
    )
      this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'writing') {
      this.options = this.buildOptions();
      this.phase = 'voting';
      this.openAnswers(now);
      this.deadline = now + this.answerMs;
    } else if (this.phase === 'voting') {
      this.result = this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) {
      this.finished = true;
    } else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): BluffView {
    const participating = this.isPlaying(viewer);
    const own = participating
      ? this.options.findIndex((option) => option.authors.includes(viewer))
      : -1;
    return {
      id: 'bluff',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      prompt: this.questions[this.round]![0],
      done: [...(this.phase === 'writing' ? this.lies : this.choices).keys()],
      options: this.options.map((option) => option.text),
      yourLie: participating ? (this.lies.get(viewer) ?? null) : null,
      yourOption: own < 0 ? null : own,
      yourChoice: participating ? (this.choices.get(viewer) ?? null) : null,
      result: this.result,
    };
  }

  private get truth(): string {
    return this.questions[this.round]![1];
  }

  private start(now: number): void {
    this.phase = 'writing';
    this.lies.clear();
    this.choices.clear();
    this.options = [];
    this.result = null;
    this.deadline = now + this.answerMs;
  }

  /** Mentiras iguais viram uma opção só. Se faltarem opções, entram as do banco. */
  private buildOptions(): Option[] {
    const options: Option[] = [{ text: upper(this.truth), authors: [] }];
    const find = (text: string) => options.find((option) => plain(option.text) === plain(text));
    for (const [playerId, text] of this.lies) {
      const same = find(text);
      if (same) same.authors.push(playerId);
      else options.push({ text, authors: [playerId] });
    }
    for (const text of this.questions[this.round]!.slice(2))
      if (options.length < MIN_OPTIONS && !find(text))
        options.push({ text: upper(text), authors: [] });
    return this.shuffle(options);
  }

  private grade(): BluffView['result'] {
    const correct = this.options.findIndex((option) => option.text === upper(this.truth));
    const bonuses = this.speedBonus((id) => this.choices.get(id) === correct);
    this.noteAnswers((id) => this.choices.get(id) === correct);
    const entries = this.context.players.map((playerId) => {
      const choice = this.choices.get(playerId) ?? null;
      const fooled = [...this.choices.values()].filter((option) =>
        this.options[option]!.authors.includes(playerId),
      ).length;
      const found = choice === correct ? FOUND_TRUTH + (bonuses.get(playerId) ?? 0) : 0;
      const points = found + fooled * FOOLED;
      this.award(playerId, points);
      this.tally.add(playerId, 'fooled', fooled);
      return { playerId, choice, fooled, points };
    });
    return {
      correct,
      authors: this.options.map((option) => option.authors),
      entries: entries.sort((a, b) => b.points - a.points),
    };
  }
}
