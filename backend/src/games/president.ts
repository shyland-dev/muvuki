import {
  PRESIDENT_PASS,
  powerOf,
  presidentOption,
  type GameAction,
  type PresidentView,
  type SuitCard,
} from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import type { GameContext, RobotMove } from './game.ts';
import { TurnGame } from './turns.ts';

const REVEAL_MS = 8_000;
const FIRST = 100;
/** Acima disso, entram dois baralhos: com um só, a mão acabaria em três jogadas. */
const ONE_DECK = 6;

interface Seat {
  readonly id: string;
  hand: SuitCard[];
  passed: boolean;
  place: number | null;
  last: number | null;
  swap: PresidentView['yourSwap'];
}

const byPower = (a: SuitCard, b: SuitCard) => powerOf(a) - powerOf(b) || a.suit - b.suit;

/** Quantas cartas o último entrega ao primeiro e o penúltimo ao segundo. */
export const swapsFor = (count: number): readonly number[] => (count > 3 ? [2, 1] : [1]);

export class PresidentGame extends TurnGame {
  private phase: PresidentView['phase'] = 'playing';
  private readonly seats: readonly Seat[];
  private turn = 0;
  private top: { seat: number; cards: SuitCard[] } | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = this.shuffle(context.players).map((id) => ({
      id,
      hand: [],
      passed: false,
      place: null,
      last: null,
      swap: null,
    }));
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step) return;
    if (this.phase !== 'playing' || this.current.id !== playerId) return;
    if (!this.options().includes(action.option)) return;
    this.noteMove(playerId);
    this.play(action.option, now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.current.id !== id) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 900, 1_500),
      action: () => ({ type: 'choose', round: this.step, option: this.suggest() }),
    };
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'playing') {
      this.noteMiss(this.current.id);
      this.play(this.top ? PRESIDENT_PASS : this.options()[0]!, now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.deal(now);
    }
  }

  override view(viewer: string | null, now: number): PresidentView {
    const own = this.seats.find(({ id }) => id === viewer);
    const isTurn = this.phase === 'playing' && this.current === own;
    return {
      id: 'president',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      seats: this.seats.map(({ id, hand, passed, place, last }) => ({
        playerId: id,
        cards: hand.length,
        passed,
        place,
        last,
      })),
      turn: this.phase === 'playing' ? this.current.id : null,
      top: this.top && { playerId: this.seats[this.top.seat]!.id, cards: this.top.cards },
      yourHand: own?.hand ?? [],
      options: isTurn ? this.options() : [],
      yourSwap: own?.swap ?? null,
    };
  }

  private get current(): Seat {
    return this.seats[this.turn]!;
  }

  /** Da jogada mais fraca para a mais forte e, por fim, passar. Quem abre a mesa não passa. */
  private options(): number[] {
    const { top } = this;
    const counts = new Map<number, number>();
    for (const card of this.current.hand)
      counts.set(powerOf(card), (counts.get(powerOf(card)) ?? 0) + 1);
    const plays = [...counts].flatMap(([power, count]) => {
      if (!top)
        return Array.from({ length: count }, (_, index) => presidentOption(power, index + 1));
      const fits = power > powerOf(top.cards[0]!) && count >= top.cards.length;
      return fits ? [presidentOption(power, top.cards.length)] : [];
    });
    return top ? [...plays, PRESIDENT_PASS] : plays;
  }

  private play(option: number, now: number): void {
    const seat = this.current;
    if (option === PRESIDENT_PASS) seat.passed = true;
    else {
      const power = Math.floor(option / 8) + 3;
      const cards = seat.hand.filter((card) => powerOf(card) === power).slice(0, (option % 8) + 1);
      seat.hand = seat.hand.filter((card) => !cards.includes(card));
      this.top = { seat: this.turn, cards };
      if (!seat.hand.length) seat.place = this.seats.filter(({ place }) => place !== null).length;
      const left = this.seats.filter(({ place }) => place === null);
      if (left.length === 1) {
        left[0]!.place = this.seats.length - 1;
        return this.close(now);
      }
    }
    this.next(now);
  }

  /** A próxima pessoa que ainda disputa a mesa. Se a volta chega a quem jogou por último, a mesa limpa. */
  private next(now: number): void {
    const { length } = this.seats;
    let index = this.turn;
    do {
      index = (index + 1) % length;
      if (index === this.top?.seat) {
        this.top = null;
        for (const seat of this.seats) seat.passed = false;
        // Quem ganhou a mesa pode já ter ficado sem cartas.
        while (this.seats[index]!.place !== null) index = (index + 1) % length;
        break;
      }
    } while (this.seats[index]!.passed || this.seats[index]!.place !== null);
    this.turn = index;
    this.openTurn(this.current.id, now);
  }

  private close(now: number): void {
    const last = this.seats.length - 1;
    for (const { id, place } of this.seats) {
      this.award(id, Math.round((FIRST * (last - place!)) / last), place ? 'place' : 'win');
      this.tally.add(id, 'place', place! + 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.step++;
    this.deadline = now + REVEAL_MS;
  }

  private deal(now: number): void {
    const { length } = this.seats;
    const deck = this.shuffle(length > ONE_DECK ? [...suitDeck(), ...suitDeck()] : suitDeck());
    this.seats.forEach((seat, index) => {
      seat.hand = deck.filter((_, card) => card % length === index).sort(byPower);
      seat.passed = false;
      seat.last = seat.place;
      seat.place = null;
      seat.swap = null;
    });
    this.top = null;
    this.phase = 'playing';
    if (this.round) {
      const ranked = [...this.seats].sort((a, b) => a.last! - b.last!);
      swapsFor(length).forEach((count, index) =>
        this.swap(ranked[index]!, ranked[length - 1 - index]!, count),
      );
      // O último da rodada anterior abre a mesa: é a compensação dele.
      this.turn = this.seats.indexOf(ranked.at(-1)!);
    } else this.turn = 0;
    this.openTurn(this.current.id, now);
  }

  private swap(rich: Seat, poor: Seat, count: number): void {
    const worst = rich.hand.slice(0, count);
    const best = poor.hand.slice(-count);
    rich.hand = [...rich.hand.slice(count), ...best].sort(byPower);
    poor.hand = [...poor.hand.slice(0, -count), ...worst].sort(byPower);
    rich.swap = { playerId: poor.id, gave: worst, got: best };
    poor.swap = { playerId: rich.id, gave: best, got: worst };
  }

  /** Abre com tudo o que tem da carta mais fraca, e não gasta ás e dois cedo nem desfaz pares à toa. */
  private suggest(): number {
    const { hand } = this.current;
    const plays = this.options().filter((option) => option !== PRESIDENT_PASS);
    const countOf = (option: number) =>
      hand.filter((card) => powerOf(card) === Math.floor(option / 8) + 3).length;
    const whole = plays.filter((option) => countOf(option) === (option % 8) + 1);
    if (!this.top) return whole[0]!;
    const [best = plays[0]] = whole;
    if (best === undefined) return PRESIDENT_PASS;
    const isPrecious = Math.floor(best / 8) + 3 >= 14 || !whole.length;
    return isPrecious && hand.length > 5 && this.chance(0.6) ? PRESIDENT_PASS : best;
  }
}
