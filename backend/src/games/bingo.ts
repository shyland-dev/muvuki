import { BINGO, BINGO_LINES, type BingoView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
const PRIZES = [100, 70, 50];
const FIRST_BALL_MS = 3_000;
const PER_COLUMN = 15;

interface Seat {
  readonly id: string;
  card: number[];
  marks: Set<number>;
}

export class BingoGame extends Game {
  private round = 0;
  private phase: BingoView['phase'] = 'playing';
  private readonly seats: readonly Seat[];
  private bag: number[] = [];
  private balls: number[] = [];
  private winners: { playerId: string; line: readonly number[] }[] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = context.players.map((id) => ({ id, card: [], marks: new Set() }));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.find(({ id }) => id === playerId);
    if (action.type !== 'choose' || !seat || this.phase !== 'playing') return;
    if (action.round !== this.round + 1) return;
    if (action.option === BINGO.claim) this.claim(seat, now);
    else if (this.balls.includes(seat.card[action.option]!)) seat.marks.add(action.option);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.find((item) => item.id === id);
    if (!seat || this.phase !== 'playing' || this.placeOf(id) !== null) return null;
    const isDone = this.missingOf(seat) === 0;
    const cell = seat.card.findIndex(
      (number, index) => !seat.marks.has(index) && this.balls.includes(number),
    );
    if (!isDone && cell < 0) return null;
    return {
      key: `${this.round}-${seat.marks.size}-${isDone}`,
      delayMs: this.think(skill, 700, 1_800),
      action: () => ({
        type: 'choose',
        round: this.round + 1,
        option: isDone ? BINGO.claim : cell,
      }),
    };
  }

  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'playing') {
      const ball = this.bag.pop();
      if (ball === undefined) return this.close(now);
      this.balls.push(ball);
      this.deadline = now + this.answerMs;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): BingoView {
    const own = this.seats.find(({ id }) => id === viewer);
    return {
      id: 'bingo',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      balls: this.balls,
      seats: this.seats.map((seat) => ({
        playerId: seat.id,
        missing: this.missingOf(seat),
        marks: [...seat.marks],
        place: this.placeOf(seat.id),
      })),
      winners: this.winners.map(({ playerId, line }) => ({
        playerId,
        line,
        card: this.seats.find(({ id }) => id === playerId)!.card,
      })),
      yourCard: own?.card ?? [],
      yourMarks: own ? [...own.marks] : [],
    };
  }

  private placeOf(id: string): number | null {
    const place = this.winners.findIndex(({ playerId }) => playerId === id);
    return place < 0 ? null : place;
  }

  private missingOf({ marks }: Seat): number {
    return Math.min(...BINGO_LINES.map((line) => line.filter((cell) => !marks.has(cell)).length));
  }

  private claim(seat: Seat, now: number): void {
    const line = BINGO_LINES.find((cells) => cells.every((cell) => seat.marks.has(cell)));
    if (!line || this.placeOf(seat.id) !== null) return;
    const place = this.winners.push({ playerId: seat.id, line }) - 1;
    this.award(seat.id, PRIZES[place]!, place ? 'place' : 'win');
    this.tally.add(seat.id, 'place', place + 1);
    // O último sem prêmio não fica marcando sozinho.
    if (this.winners.length === Math.min(BINGO.winners, this.seats.length - 1)) this.close(now);
  }

  private close(now: number): void {
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    for (const seat of this.seats) {
      const columns = Array.from({ length: BINGO.side }, (_, column) =>
        this.shuffle(
          Array.from({ length: PER_COLUMN }, (_, index) => column * PER_COLUMN + index + 1),
        )
          .slice(0, BINGO.side)
          .sort((a, b) => a - b),
      );
      seat.card = Array.from({ length: BINGO.side ** 2 }, (_, cell) =>
        cell === BINGO.free ? 0 : columns[cell % BINGO.side]![Math.floor(cell / BINGO.side)]!,
      );
      seat.marks = new Set([BINGO.free]);
    }
    this.bag = this.shuffle(Array.from({ length: BINGO.balls }, (_, index) => index + 1));
    this.balls = [];
    this.winners = [];
    this.phase = 'playing';
    this.deadline = now + FIRST_BALL_MS;
  }
}
