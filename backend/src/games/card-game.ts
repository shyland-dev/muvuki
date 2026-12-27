import type { CardTableBase, GameId, SuitCard } from '@muvuki/shared';
import type { GameContext } from './game.ts';
import { TurnGame } from './turns.ts';

const REVEAL_MS = 9_000;
const FIRST = 100;

export interface CardSeatState {
  readonly id: string;
  hand: SuitCard[];
  /** De 0, a colocação de quem já terminou. */
  place: number | null;
  score: number | null;
}

/** Jogos de baralho com uma mesa só: os lugares, as mãos, a vez e a colocação no fim. */
export abstract class CardGame extends TurnGame {
  protected readonly seats: readonly CardSeatState[];
  protected turn = 0;
  protected isOver = false;

  constructor(context: GameContext) {
    super(context);
    this.seats = this.shuffle(context.players).map((id) => ({
      id,
      hand: [],
      place: null,
      score: null,
    }));
  }

  protected abstract deal(now: number): void;

  protected get current(): CardSeatState {
    return this.seats[this.turn]!;
  }

  protected isTurnOf(playerId: string): boolean {
    return !this.isOver && this.current.id === playerId;
  }

  /** O lugar seguinte que ainda tem cartas. */
  protected after(index: number): number {
    const { length } = this.seats;
    for (let step = 1; step < length; step++)
      if (this.seats[(index + step) % length]!.hand.length) return (index + step) % length;
    return index;
  }

  protected openSeat(index: number, now: number): void {
    this.turn = index;
    this.openTurn(this.current.id, now);
  }

  /** Dá `size` cartas a cada um e devolve o que sobrou. */
  protected handOut(deck: readonly SuitCard[], size: number, sort: (hand: SuitCard[]) => void) {
    this.seats.forEach((seat, index) => {
      seat.hand = deck.slice(index * size, (index + 1) * size);
      sort(seat.hand);
      seat.place = null;
      seat.score = null;
    });
    this.isOver = false;
    return deck.slice(this.seats.length * size);
  }

  /** Coloca cada um pelo valor, do menor para o maior. Empatados dividem a posição. */
  protected rank(valueOf: (seat: CardSeatState) => number): void {
    const values = this.seats.map(valueOf);
    this.seats.forEach((seat, index) => {
      seat.place = values.filter((value) => value < values[index]!).length;
    });
  }

  /** De 100, para o primeiro, a 0, para o último. */
  protected placePoints(place: number): number {
    const last = this.seats.length - 1;
    return Math.round((FIRST * (last - place)) / last);
  }

  protected close(now: number, pointsOf = (seat: CardSeatState) => this.placePoints(seat.place!)) {
    for (const seat of this.seats) {
      this.award(seat.id, pointsOf(seat), seat.place ? 'place' : 'win');
      this.tally.add(seat.id, 'place', seat.place! + 1);
    }
    this.endRound();
    this.isOver = true;
    this.step++;
    this.deadline = now + REVEAL_MS;
  }

  protected nextRound(now: number): void {
    if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.deal(now);
    }
  }

  protected common<Id extends GameId>(id: Id, viewer: string | null, now: number) {
    const own = this.seats.find((seat) => seat.id === viewer);
    return {
      id,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      seats: this.seats.map(({ id, hand, place, score }) => ({
        playerId: id,
        cards: hand.length,
        place,
        score,
      })),
      turn: this.isOver ? null : this.current.id,
      yourHand: own?.hand ?? [],
    } satisfies CardTableBase & { id: Id };
  }
}
