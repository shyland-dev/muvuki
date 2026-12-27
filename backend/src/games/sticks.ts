import { STICKS_IN_HAND, type GameAction, type SticksView } from '@muvuki/shared';
import type { GameContext, RobotMove } from './game.ts';
import { TurnGame } from './turns.ts';

const REVEAL_MS = 9_000;
const EXACT = 100;
const CLOSEST = 50;

interface Seat {
  readonly id: string;
  sticks: number | null;
  guess: number | null;
  points: number;
}

/** Porrinha: cada um esconde até três palitos, e um por vez diz quantos há em todas as mãos. */
export class SticksGame extends TurnGame {
  private phase: SticksView['phase'] = 'hiding';
  private seats: Seat[];
  private turn = 0;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = this.shuffle(context.players).map((id) => ({
      id,
      sticks: null,
      guess: null,
      points: 0,
    }));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.find(({ id }) => id === playerId);
    if (action.type !== 'choose' || action.round !== this.step || !seat) return;
    const { option } = action;
    if (this.phase === 'hiding' && option >= 0 && option <= STICKS_IN_HAND) {
      seat.sticks = option;
      this.settle(now);
    } else if (this.phase === 'guessing' && this.current === seat && this.isFree(option)) {
      this.noteMove(playerId);
      this.guess(option, now);
    }
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.find((item) => item.id === id)!;
    const isHiding = this.phase === 'hiding' && seat.sticks === null;
    if (!isHiding && (this.phase !== 'guessing' || this.current !== seat)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_200, 2_000),
      action: () => ({
        type: 'choose',
        round: this.step,
        option: isHiding ? this.anyHand() : this.suggest(),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'hiding') return;
    const ready = new Set(this.seats.filter(({ sticks }) => sticks !== null).map(({ id }) => id));
    if (this.everyoneIn(ready)) this.openGuesses(now);
  }

  override advance(now: number): void {
    if (this.phase === 'hiding') this.openGuesses(now);
    else if (this.phase === 'guessing') {
      this.noteMiss(this.current.id);
      this.guess(this.suggest(), now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      // Quem falou primeiro agora fala por último: ouvir os outros palpites ajuda.
      this.seats = [...this.seats.slice(1), this.seats[0]!];
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): SticksView {
    const isOpen = this.phase === 'reveal';
    return {
      id: 'sticks',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      seats: this.seats.map(({ id, sticks, guess, points }) => ({
        playerId: id,
        ready: sticks !== null,
        guess,
        sticks: isOpen ? sticks : null,
        points,
      })),
      turn: this.phase === 'guessing' ? this.current.id : null,
      total: isOpen ? this.total : null,
      yourSticks: this.seats.find(({ id }) => id === viewer)?.sticks ?? null,
    };
  }

  private get current(): Seat {
    return this.seats[this.turn]!;
  }

  private get total(): number {
    return this.seats.reduce((sum, { sticks }) => sum + (sticks ?? 0), 0);
  }

  /** Ninguém repete o palpite de outro. */
  private isFree(guess: number): boolean {
    const top = this.seats.length * STICKS_IN_HAND;
    return guess >= 0 && guess <= top && this.seats.every((seat) => seat.guess !== guess);
  }

  private anyHand(): number {
    return Math.floor(this.context.random() * (STICKS_IN_HAND + 1));
  }

  private start(now: number): void {
    for (const seat of this.seats) Object.assign(seat, { sticks: null, guess: null, points: 0 });
    this.phase = 'hiding';
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private openGuesses(now: number): void {
    for (const seat of this.seats) seat.sticks ??= this.anyHand();
    this.phase = 'guessing';
    this.turn = 0;
    this.openTurn(this.current.id, now);
  }

  private guess(guess: number, now: number): void {
    this.current.guess = guess;
    this.turn++;
    if (this.turn < this.seats.length) this.openTurn(this.current.id, now);
    else this.close(now);
  }

  private close(now: number): void {
    const gaps = this.seats.map(({ guess }) => Math.abs(guess! - this.total));
    const best = Math.min(...gaps);
    this.seats.forEach((seat, index) => {
      const isExact = !gaps[index];
      this.tally.add(seat.id, 'right', isExact ? 1 : 0, 1);
      if (gaps[index] !== best) return;
      seat.points = isExact ? EXACT : CLOSEST;
      this.award(seat.id, seat.points, isExact ? 'right' : 'closest');
    });
    this.endRound();
    this.phase = 'reveal';
    this.step++;
    this.deadline = now + REVEAL_MS;
  }

  /** O livre mais perto do esperado: os próprios palitos e, dos outros, um e meio cada. */
  private suggest(): number {
    const others = this.seats.length - 1;
    const luck = (this.context.random() - 0.5) * Math.sqrt(others) * 2.5;
    const expected = this.current.sticks! + others * 1.5 + luck;
    return Array.from({ length: this.seats.length * STICKS_IN_HAND + 1 }, (_, guess) => guess)
      .filter((guess) => this.isFree(guess))
      .sort((a, b) => Math.abs(a - expected) - Math.abs(b - expected))[0]!;
  }
}
