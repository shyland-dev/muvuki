import type { GameAction, StopView } from '@muvuki/shared';
import { Game, plain, type GameContext } from './game.ts';
import { STOP_LETTERS, STOP_TOPICS } from './stop-topics.ts';

const TOPICS = 5;
/** O que sobra para os outros depois do "Stop!". */
const LAST_CALL_MS = 6_000;
const REVIEW_MS = 45_000;
const REVEAL_MS = 15_000;
const ONLY_ONE = 60;
const UNIQUE = 40;
const REPEATED = 20;

interface Entry {
  readonly topic: number;
  readonly text: string;
  readonly authors: string[];
  /** Começa com a letra sorteada. */
  readonly fits: boolean;
  readonly rejections: Set<string>;
}

/** Stop, ou adedonha: uma letra, cinco temas, e a turma decide o que vale. */
export class StopGame extends Game {
  private readonly letters: string[];
  private round = 0;
  private phase: StopView['phase'] = 'writing';
  private topics: string[] = [];
  private readonly answers = new Map<string, readonly string[]>();
  /** Quem terminou de escrever ou, depois, de conferir. */
  private readonly done = new Set<string>();
  private stopperId: string | null = null;
  private entries: Entry[] = [];
  private readonly earned = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.letters = this.shuffle(STOP_LETTERS[context.language]).slice(0, this.rounds);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void | 'silent' {
    if (action.type === 'answers' && this.phase === 'writing') {
      if (action.round !== this.round + 1 || this.done.has(playerId)) return;
      if (action.values.length !== TOPICS) return;
      this.answers.set(playerId, action.values);
      if (!action.stop || !action.values.every((text) => this.fits(text))) return 'silent';
      this.done.add(playerId);
      if (!this.stopperId) {
        this.stopperId = playerId;
        this.deadline = Math.min(this.deadline, now + LAST_CALL_MS);
      }
      this.settle(now);
    } else if (action.type === 'choose' && this.phase === 'reviewing') {
      const entry = this.entries[action.option];
      if (action.round !== this.round + 1 || !entry?.fits || entry.authors.includes(playerId))
        return;
      if (!entry.rejections.delete(playerId)) entry.rejections.add(playerId);
    } else if (action.type === 'seen' && this.phase === 'reviewing') {
      this.done.add(playerId);
      this.settle(now);
    }
  }

  override settle(now: number): void {
    if (this.phase !== 'reveal' && this.everyoneIn(this.done)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'writing') {
      this.entries = this.collect();
      this.done.clear();
      this.phase = 'reviewing';
      // Ninguém escreveu nada que valha: não há o que conferir.
      this.deadline = now + (this.entries.some(({ fits }) => fits) ? REVIEW_MS : 0);
    } else if (this.phase === 'reviewing') {
      this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): StopView {
    const participating = this.isPlaying(viewer);
    return {
      id: 'stop',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      letter: this.letters[this.round]!,
      topics: this.topics,
      stopperId: this.stopperId,
      done: [...this.done],
      yourAnswers: participating ? (this.answers.get(viewer) ?? []) : [],
      entries: this.entries.map((entry) => ({
        topic: entry.topic,
        text: entry.text,
        authors: entry.authors,
        fits: entry.fits,
        rejections: [...entry.rejections],
        valid: this.isValid(entry),
      })),
      scores:
        this.phase === 'reveal'
          ? [...this.earned]
              .map(([playerId, points]) => ({ playerId, points }))
              .sort((a, b) => b.points - a.points)
          : null,
    };
  }

  private fits(text: string): boolean {
    return plain(text)[0] === this.letters[this.round];
  }

  /** Cai com a rejeição de mais da metade dos outros. */
  private isValid({ fits, authors, rejections }: Entry): boolean {
    const judges = this.context.players.filter(
      (id) => !authors.includes(id) && (this.context.isActive(id) || rejections.has(id)),
    );
    return fits && (!judges.length || rejections.size <= judges.length / 2);
  }

  /** Respostas iguais do mesmo tema viram uma só. */
  private collect(): Entry[] {
    const entries: Entry[] = [];
    this.topics.forEach((_, topic) => {
      for (const [playerId, answers] of this.answers) {
        const text = answers[topic]!;
        if (!plain(text)) continue;
        const same = entries.find(
          (entry) => entry.topic === topic && plain(entry.text) === plain(text),
        );
        if (same) same.authors.push(playerId);
        else
          entries.push({
            topic,
            text,
            authors: [playerId],
            fits: this.fits(text),
            rejections: new Set(),
          });
      }
    });
    return entries;
  }

  private grade(): void {
    const valid = this.entries.filter((entry) => this.isValid(entry));
    for (const id of this.context.players) {
      const own = valid.filter((entry) => entry.authors.includes(id));
      let points = 0;
      for (const { topic, authors } of own) {
        const isAlone = valid.filter((entry) => entry.topic === topic).length === 1;
        points += authors.length > 1 ? REPEATED : isAlone ? ONLY_ONE : UNIQUE;
      }
      const isFirst = id === this.stopperId && own.length === TOPICS && this.context.speedBonus;
      if (isFirst) {
        points += 50;
        this.tally.add(id, 'firsts', 1);
      }
      this.earned.set(id, points);
      this.award(id, points);
      this.tally.add(id, 'right', own.length, TOPICS);
    }
  }

  private start(now: number): void {
    this.topics = this.context
      .draw(STOP_TOPICS, TOPICS)
      .map((topic) => topic[this.context.language]);
    this.answers.clear();
    this.done.clear();
    this.earned.clear();
    this.entries = [];
    this.stopperId = null;
    this.phase = 'writing';
    this.deadline = now + this.answerMs;
  }
}
