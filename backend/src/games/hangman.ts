import { HANGMAN, type GameAction, type HangmanView } from '@muvuki/shared';
import { Game, plain, type GameContext, type RobotMove } from './game.ts';
import { HANGMAN_WORDS, type HangmanWord } from './hangman-words.ts';

const REVEAL_MS = 8_000;
const SOLVED = 60;
/** Por erro que sobrou. */
const SPARE = 10;
/** As letras mais comuns primeiro, nos três idiomas. */
const COMMON = 'AEOSRINLTDCUMPBGVHFQZXJKYW';

interface Seat {
  readonly letters: number[];
  points: number | null;
}

/** Forca: a mesma palavra para todos, cada um na sua. */
export class HangmanGame extends Game {
  private round = 0;
  private phase: HangmanView['phase'] = 'answering';
  private readonly words: readonly HangmanWord[];
  private seats = new Map<string, Seat>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.words = context.draw(HANGMAN_WORDS[context.language], context.rules.rounds);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.get(playerId);
    if (action.type !== 'choose' || this.phase !== 'answering' || !seat) return;
    if (action.round !== this.round + 1 || action.option >= HANGMAN.letters.length) return;
    if (this.isDone(seat) || seat.letters.includes(action.option)) return;
    seat.letters.push(action.option);
    if (this.isSolved(seat)) this.register(playerId, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.get(id);
    if (this.phase !== 'answering' || !seat || this.isDone(seat)) return null;
    return {
      key: `${this.round}-${seat.letters.length}`,
      delayMs: this.think(skill, 1_200, 3_500),
      action: () => ({
        type: 'choose',
        round: this.round + 1,
        option: this.guess(seat, skill * 0.75),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'answering') return;
    const done = new Set([...this.seats].filter(([, seat]) => this.isDone(seat)).map(([id]) => id));
    if (this.everyoneIn(done)) this.close(now);
  }

  override advance(now: number): void {
    if (this.phase === 'answering') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): HangmanView {
    const { category, word } = this.words[this.round]!;
    const own = viewer === null ? undefined : this.seats.get(viewer);
    const isOpen = this.phase === 'reveal';
    return {
      id: 'hangman',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      category,
      length: this.letters.length,
      boards: this.context.players.map((playerId) => {
        const seat = this.seats.get(playerId)!;
        return {
          playerId,
          misses: this.missesOf(seat),
          found: this.letters.filter((letter) => seat.letters.includes(letter)).length,
          timeMs: this.timeOf(playerId),
          points: seat.points,
        };
      }),
      word: isOpen ? word.toLocaleUpperCase('pt-BR') : null,
      yourWord: own
        ? [...word.normalize('NFC').toLocaleUpperCase('pt-BR')].map((letter, index) =>
            own.letters.includes(this.letters[index]!) ? letter : null,
          )
        : [],
      yourLetters: own?.letters ?? [],
    };
  }

  /** A palavra em números de letras, sem acento. */
  private get letters(): number[] {
    return [...plain(this.words[this.round]!.word)].map((letter) =>
      HANGMAN.letters.indexOf(letter),
    );
  }

  private missesOf({ letters }: Seat): number {
    return letters.filter((letter) => !this.letters.includes(letter)).length;
  }

  private isSolved({ letters }: Seat): boolean {
    return this.letters.every((letter) => letters.includes(letter));
  }

  private isDone(seat: Seat): boolean {
    return this.isSolved(seat) || this.missesOf(seat) >= HANGMAN.misses;
  }

  private guess({ letters }: Seat, skill: number): number {
    const open = [...COMMON]
      .map((letter) => HANGMAN.letters.indexOf(letter))
      .filter((letter) => !letters.includes(letter));
    const right = open.filter((letter) => this.letters.includes(letter));
    const from = this.chance(skill) ? right : open;
    return from[Math.floor(this.context.random() * Math.min(4, from.length))]!;
  }

  private start(now: number): void {
    this.seats = new Map(this.context.players.map((id) => [id, { letters: [], points: null }]));
    this.phase = 'answering';
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    const isRight = (id: string) => this.isSolved(this.seats.get(id)!);
    const bonus = this.speedBonus(isRight);
    for (const [id, seat] of this.seats) {
      const spare = HANGMAN.misses - this.missesOf(seat);
      seat.points = isRight(id)
        ? this.awardParts(id, { right: SOLVED + spare * SPARE, speed: bonus.get(id) ?? 0 })
        : 0;
    }
    this.noteAnswers(isRight);
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
