import { LIMITS, type BluffView, type GameAction, type PointReason } from '@muvuki/shared';
import { BLUFF_QUESTIONS, type BluffQuestion } from './bluff-questions.ts';
import { ActionError, Game, plain, type GameContext } from './game.ts';
import { QUIP_PROMPTS } from './quip-prompts.ts';

const REVEAL_MS = 14_000;
const FOUND_TRUTH = 100;
const FOOLED = 50;
const PER_VOTE = 50;
const FAVORITE = 100;
const MIN_OPTIONS = 4;

interface Option {
  readonly text: string;
  /** Quem escreveu. Vazio na verdade e nas mentiras do banco. */
  readonly authors: string[];
}

/** Tudo em maiúsculas, para a escrita não entregar a verdade. */
const upper = (text: string) => text.toLocaleUpperCase('pt-BR');

/**
 * Blefe: cada um inventa uma resposta falsa e depois todos procuram a verdadeira.
 * Frase Premiada: não há verdade, e todos votam na resposta mais engraçada.
 */
export class BluffGame extends Game {
  private readonly id: BluffView['id'];
  /** No Frase Premiada, só o começo da piada. */
  private readonly questions: readonly (BluffQuestion | readonly [string])[];
  private round = 0;
  private phase: BluffView['phase'] = 'writing';
  private readonly lies = new Map<string, string>();
  private readonly choices = new Map<string, number>();
  private options: Option[] = [];
  private result: BluffView['result'] = null;

  constructor(context: GameContext, now: number, id: BluffView['id']) {
    super(context);
    this.id = id;
    this.questions =
      id === 'bluff'
        ? context.draw(BLUFF_QUESTIONS, this.rounds).map((question) => question[context.language])
        : context
            .draw(QUIP_PROMPTS, this.rounds)
            .map((prompt) => [prompt[context.language]] as const);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type === 'lie' && this.phase === 'writing' && !this.lies.has(playerId)) {
      if (!plain(action.text)) return;
      if (this.truth === undefined) this.lies.set(playerId, action.text);
      else {
        if (action.text.length > LIMITS.lieLength) return;
        if (plain(action.text) === plain(this.truth)) throw new ActionError('lie_is_truth');
        this.lies.set(playerId, upper(action.text));
      }
      this.settle(now);
    }
    if (action.type === 'choose' && this.phase === 'voting') {
      const option = this.options[action.option];
      if (action.round !== this.round + 1 || !option || option.authors.includes(playerId)) return;
      if (this.choices.get(playerId) === action.option) return;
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
      // Sem duas frases, não há o que votar.
      this.deadline = now + (this.options.length > 1 ? this.answerMs : 0);
    } else if (this.phase === 'voting') {
      this.result = this.truth === undefined ? this.countVotes() : this.grade(this.truth);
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
      id: this.id,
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

  private get truth(): string | undefined {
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
    const options: Option[] =
      this.truth === undefined ? [] : [{ text: upper(this.truth), authors: [] }];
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

  private votesFor(playerId: string): number {
    return [...this.choices.values()].filter((option) =>
      this.options[option]!.authors.includes(playerId),
    ).length;
  }

  private countVotes(): BluffView['result'] {
    const votes = this.options.map(
      (_, index) => [...this.choices.values()].filter((option) => option === index).length,
    );
    const most = Math.max(1, ...votes);
    const right = votes.flatMap((count, index) => (count === most ? [index] : []));
    return this.finish(right, (playerId) => {
      const liked = this.votesFor(playerId);
      this.tally.add(playerId, 'liked', liked);
      const isFavorite = right.some((index) => this.options[index]!.authors.includes(playerId));
      return { votes: liked * PER_VOTE, bonus: isFavorite ? FAVORITE : 0 };
    });
  }

  private grade(truth: string): BluffView['result'] {
    const correct = this.options.findIndex((option) => option.text === upper(truth));
    const bonuses = this.speedBonus((id) => this.choices.get(id) === correct);
    this.noteAnswers((id) => this.choices.get(id) === correct);
    return this.finish([correct], (playerId) => {
      const fooled = this.votesFor(playerId);
      this.tally.add(playerId, 'fooled', fooled);
      const right = this.choices.get(playerId) === correct ? FOUND_TRUTH : 0;
      return { right, speed: bonuses.get(playerId) ?? 0, fooled: fooled * FOOLED };
    });
  }

  private finish(
    right: readonly number[],
    partsOf: (playerId: string) => Partial<Record<PointReason, number>>,
  ): BluffView['result'] {
    const entries = this.context.players.map((playerId) => {
      const points = this.awardParts(playerId, partsOf(playerId));
      return {
        playerId,
        choice: this.choices.get(playerId) ?? null,
        fooled: this.votesFor(playerId),
        points,
      };
    });
    return {
      right,
      authors: this.options.map((option) => option.authors),
      entries: entries.sort((a, b) => b.points - a.points),
    };
  }
}
