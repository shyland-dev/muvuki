import type { GameAction, ImpostorView } from '@muvuki/shared';
import { ActionError, Game, type GameContext } from './game.ts';
import { WORD_SETS } from './impostor-words.ts';

const PHASE_MS = {
  secret: 20_000,
  voting: 30_000,
  lastChance: 20_000,
  reveal: 15_000,
} as const satisfies Partial<Record<ImpostorView['phase'], number>>;

const OPTIONS = 5;
const CREW_WIN = 100;
const RIGHT_VOTE = 50;
const ESCAPED = 200;
const GUESSED_WORD = 100;

/** Só as palavras, sem acentos nem pontuação, com espaço nas pontas. */
const asWords = (text: string) =>
  ` ${text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();

export class ImpostorGame extends Game {
  private phase: ImpostorView['phase'] = 'secret';
  private readonly category: string;
  private readonly word: string;
  private readonly options: readonly string[];
  private readonly impostorId: string;
  private readonly order: readonly string[];
  /** Quem já concluiu a etapa atual (segredo visto ou pronto para votar). */
  private done = new Set<string>();
  private readonly clues: { playerId: string; text: string | null }[] = [];
  private readonly votes = new Map<string, string>();
  private suspect: string | null = null;
  private result: ImpostorView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    const [set] = context.draw(WORD_SETS[context.language], 1);
    this.category = set!.category;
    this.word = context.draw(set!.words, 1)[0]!;
    const others = this.shuffle(set!.words.filter((word) => word !== this.word));
    this.options = this.shuffle([this.word, ...others.slice(0, OPTIONS - 1)]);
    this.impostorId = this.shuffle(context.players)[0]!;
    this.order = this.shuffle(context.players);
    this.deadline = now + PHASE_MS.secret;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    switch (action.type) {
      case 'seen':
        if (this.phase !== 'secret' && this.phase !== 'discussion') return;
        this.done.add(playerId);
        break;
      case 'clue':
        if (this.phase !== 'clues' || this.turn !== playerId) return;
        if (playerId !== this.impostorId && normalize(action.text).includes(normalize(this.word))) {
          throw new ActionError('clue_reveals_word');
        }
        this.clues.push({ playerId, text: action.text });
        // Acertou a palavra na própria dica: vence na hora, sem votação.
        if (playerId === this.impostorId && asWords(action.text).includes(asWords(this.word)))
          this.finish(false, true, now);
        else this.nextTurn(now);
        return;
      case 'accuse':
        if (
          this.phase !== 'voting' ||
          action.playerId === playerId ||
          !this.points.has(action.playerId)
        )
          return;
        // Repetir o mesmo voto não muda a hora dele.
        if (this.votes.get(playerId) === action.playerId) return;
        this.votes.set(playerId, action.playerId);
        this.register(playerId, now);
        break;
      case 'word':
        if (
          this.phase !== 'lastChance' ||
          playerId !== this.impostorId ||
          !this.options.includes(action.word)
        )
          return;
        this.finish(true, action.word === this.word, now);
        return;
      default:
        return;
    }
    this.settle(now);
  }

  override settle(now: number): void {
    const skipTurn =
      this.phase === 'clues' && this.turn !== null && !this.context.isActive(this.turn);
    const allDone =
      (this.phase === 'secret' || this.phase === 'discussion') && this.everyoneIn(this.done);
    const allVoted = this.phase === 'voting' && this.everyoneIn(this.votes);
    const impostorGone = this.phase === 'lastChance' && !this.context.isActive(this.impostorId);
    if (skipTurn || allDone || allVoted || impostorGone) this.advance(now);
  }

  override advance(now: number): void {
    switch (this.phase) {
      case 'secret':
        this.enter('clues', now);
        this.settle(now);
        break;
      case 'clues':
        this.clues.push({ playerId: this.turn!, text: null });
        this.nextTurn(now);
        break;
      case 'discussion':
        this.enter('voting', now);
        break;
      case 'voting':
        this.suspect = this.mostVoted();
        if (this.suspect === this.impostorId) {
          this.enter('lastChance', now);
          this.settle(now);
        } else this.finish(false, false, now);
        break;
      case 'lastChance':
        this.finish(true, false, now);
        break;
      case 'reveal':
        this.finished = true;
    }
  }

  override view(viewer: string | null, now: number): ImpostorView {
    const participating = this.isPlaying(viewer);
    const impostor = viewer === this.impostorId;
    return {
      id: 'impostor',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      category: this.category,
      secret: participating ? { impostor, word: impostor ? null : this.word } : null,
      done: this.phase === 'voting' ? [...this.votes.keys()] : [...this.done],
      turn: this.turn,
      clues: this.clues,
      yourVote: participating ? (this.votes.get(viewer) ?? null) : null,
      options: this.phase === 'lastChance' && impostor ? this.options : null,
      suspect: this.suspect,
      result: this.result,
    };
  }

  private get turn(): string | null {
    return this.phase === 'clues' ? this.order[this.clues.length % this.order.length]! : null;
  }

  private enter(phase: ImpostorView['phase'], now: number): void {
    this.phase = phase;
    this.done = new Set();
    // A última chance vem depois dos votos e não pode apagar a ordem deles.
    if (phase === 'voting') this.openAnswers(now);
    this.deadline = now + this.durationOf(phase);
  }

  private durationOf(phase: ImpostorView['phase']): number {
    if (phase === 'clues') return this.answerMs;
    if (phase === 'discussion') return this.context.rules.discussion * 1_000;
    return PHASE_MS[phase];
  }

  private nextTurn(now: number): void {
    if (this.clues.length === this.order.length * this.rounds) this.enter('discussion', now);
    else {
      this.deadline = now + this.answerMs;
      this.settle(now);
    }
  }

  /** Empate não acusa ninguém. */
  private mostVoted(): string | null {
    const counts = new Map<string, number>();
    for (const target of this.votes.values()) counts.set(target, (counts.get(target) ?? 0) + 1);
    const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
    return first && first[1] !== second?.[1] ? first[0] : null;
  }

  private finish(caught: boolean, guessedWord: boolean, now: number): void {
    const bonuses = this.speedBonus((id) => this.votes.get(id) === this.impostorId);
    if (!caught) this.award(this.impostorId, ESCAPED, 'survived');
    else if (guessedWord) this.award(this.impostorId, GUESSED_WORD, 'right');
    const outcome = !caught && !guessedWord ? 'escaped' : guessedWord ? 'guessedWord' : 'caught';
    this.tally.add(this.impostorId, outcome, 1);
    for (const id of this.context.players) {
      if (id === this.impostorId) continue;
      if (caught && !guessedWord) {
        this.award(id, CREW_WIN, 'win');
        this.tally.add(id, 'crewWin', 1);
      }
      if (this.votes.get(id) === this.impostorId) {
        this.awardParts(id, { right: RIGHT_VOTE, speed: bonuses.get(id) ?? 0 });
        this.tally.add(id, 'foundImpostor', 1);
      }
    }
    this.endRound();
    this.enter('reveal', now);
    this.result = {
      impostorId: this.impostorId,
      word: this.word,
      caught,
      guessedWord,
      votes: [...this.votes].map(([from, to]) => ({ from, to })),
      entries: this.scores(),
    };
  }
}
