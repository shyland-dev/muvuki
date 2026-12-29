import {
  WORD_LENGTH,
  WORD_TRIES,
  type GameAction,
  type WordMark,
  type WordView,
} from '@muvuki/shared';
import { ActionError, Game, type GameContext, type RobotMove } from './game.ts';
import { SECRET_WORDS } from './secret-words.ts';
import { isWord } from './word-lists.ts';

const REVEAL_MS = 10_000;
const FIRST_TRY = 150;
const PER_TRY = 20;

/** 2: letra no lugar certo; 1: existe em outro lugar; 0: não existe. Letras repetidas contam uma vez cada. */
export function markWord(guess: string, secret: string): WordMark[] {
  const left = [...secret].filter((letter, index) => guess[index] !== letter);
  return [...guess].map((letter, index) => {
    if (secret[index] === letter) return 2;
    const found = left.indexOf(letter);
    if (found < 0) return 0;
    left.splice(found, 1);
    return 1;
  });
}

/** Todos caçam a mesma palavra, cada um no seu aparelho. */
export class WordGame extends Game {
  private round = 0;
  private phase: WordView['phase'] = 'answering';
  private readonly words: string[];
  private readonly tries = new Map<string, string[]>();
  private readonly roundPoints = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.words = context.draw(SECRET_WORDS[context.language], this.rounds);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'word' || this.phase !== 'answering' || this.isDone(playerId)) return;
    const word = action.word.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
    if (!new RegExp(`^[A-Z]{${WORD_LENGTH}}$`).test(word)) return;
    // Repetir a última é um toque duplo.
    if (this.tries.get(playerId)!.at(-1) === word) return;
    // Não gasta a tentativa.
    if (!isWord(this.context.language, word)) throw new ActionError('unknown_word');
    const tries = this.tries.get(playerId)!;
    tries.push(word);
    if (word === this.word) this.register(playerId, now);
    this.settle(now);
  }

  /** Chuta palavras do banco. A chance de acertar cresce a cada tentativa. */
  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'answering' || this.isDone(id)) return null;
    const count = this.tries.get(id)!.length;
    const others = SECRET_WORDS[this.context.language].filter((word) => word !== this.word);
    return {
      key: `${this.round}-${count}`,
      delayMs: this.think(skill, 6_000, 12_000),
      action: () => ({
        type: 'word',
        word: this.chance(skill * 0.15 * count) ? this.word : this.shuffle(others)[0]!,
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'answering') return;
    if (this.everyoneIn({ has: (id) => this.isDone(id) })) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'answering') {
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

  override view(viewer: string | null, now: number): WordView {
    const participating = this.isPlaying(viewer);
    return {
      id: 'word',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      // Só as cores são públicas: as letras entregariam a palavra aos outros.
      boards: this.context.players.map((playerId) => ({
        playerId,
        marks: this.tries.get(playerId)!.map((word) => markWord(word, this.word)),
        tries: this.phase === 'reveal' ? this.tries.get(playerId)! : null,
        solved: this.isSolved(playerId),
        timeMs: this.timeOf(playerId),
        points: this.phase === 'reveal' ? this.roundPoints.get(playerId)! : null,
      })),
      yourTries: participating ? this.tries.get(viewer)! : [],
      word: this.phase === 'reveal' ? this.word : null,
    };
  }

  private get word(): string {
    return this.words[this.round]!;
  }

  private isSolved(playerId: string): boolean {
    return this.tries.get(playerId)!.at(-1) === this.word;
  }

  private isDone(playerId: string): boolean {
    return this.isSolved(playerId) || this.tries.get(playerId)!.length === WORD_TRIES;
  }

  /** Conta as tentativas e, entre quem acertou, a ordem de chegada. */
  private grade(): void {
    const bonuses = this.speedBonus((id) => this.isSolved(id));
    this.noteAnswers((id) => this.isSolved(id));
    for (const id of this.context.players) {
      const base = FIRST_TRY - PER_TRY * (this.tries.get(id)!.length - 1);
      const right = this.isSolved(id) ? base : 0;
      this.roundPoints.set(id, this.awardParts(id, { right, speed: bonuses.get(id) ?? 0 }));
      if (this.isSolved(id)) this.tally.add(id, 'tries', this.tries.get(id)!.length);
    }
  }

  private start(now: number): void {
    for (const id of this.context.players) this.tries.set(id, []);
    this.phase = 'answering';
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }
}
