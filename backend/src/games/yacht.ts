import { YACHT, type GameAction, type YachtView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const DICE = 5;
const ALL = 31;
const REVEAL_MS = 5_000;
const FINAL_MS = 9_000;
const WIN = 50;
const [STRAIGHT, FULL, FOUR, GENERAL] = [6, 7, 8, 9];
/** Quanto se espera de cada linha. Os robôs deixam para depois a que está rendendo menos que isso. */
const USUAL = [2, 5, 8, 11, 14, 17, 13, 15, 14, 6];

/** Quanto os dados valem em uma linha da cartela. */
export function worthOf(dice: readonly number[], line: number): number {
  const counts = [1, 2, 3, 4, 5, 6].map((face) => dice.filter((die) => die === face).length);
  if (line < STRAIGHT) return counts[line]! * (line + 1);
  const most = Math.max(...counts);
  if (line === STRAIGHT) return most === 1 && !(counts[0] && counts[5]) ? 20 : 0;
  if (line === FULL) return most === 3 && counts.includes(2) ? 30 : 0;
  if (line === FOUR) return most >= 4 ? 40 : 0;
  return line === GENERAL && most === DICE ? 50 : 0;
}

interface Seat {
  readonly id: string;
  readonly lines: (number | null)[];
  dice: number[];
  held: number;
  rolls: number;
  line: number | null;
  gained: number;
  /** Muda a cada jogada: um toque repetido não joga os dados duas vezes. */
  step: number;
}

export class YachtGame extends Game {
  private round = 0;
  private phase: YachtView['phase'] = 'playing';
  private readonly seats: readonly Seat[];

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = context.players.map((id) => ({
      id,
      lines: Array<null>(YACHT.lines).fill(null),
      dice: [],
      held: 0,
      rolls: 0,
      line: null,
      gained: 0,
      step: 0,
    }));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.find(({ id }) => id === playerId);
    if (action.type !== 'choose' || this.phase !== 'playing' || !seat) return;
    if (seat.line !== null || action.round !== seat.step) return;
    const { option } = action;
    if (option < ALL && seat.rolls < YACHT.rolls) this.roll(seat, option);
    else if (option >= YACHT.score && seat.lines[option - YACHT.score] === null) {
      this.mark(seat, option - YACHT.score);
      this.settle(now);
    }
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.find((item) => item.id === id);
    if (this.phase !== 'playing' || !seat || seat.line !== null) return null;
    return {
      key: `${this.round}-${seat.step}`,
      delayMs: this.think(skill, 1_800, 2_500),
      action: () => ({ type: 'choose', round: seat.step, option: this.suggest(seat) }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    const done = new Set(this.seats.filter(({ line }) => line !== null).map(({ id }) => id));
    if (this.everyoneIn(done)) this.close(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): YachtView {
    const own = this.seats.find(({ id }) => id === viewer);
    return {
      id: 'yacht',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      seats: this.seats.map((seat) => ({
        playerId: seat.id,
        dice: seat.dice,
        held: seat.held,
        rolls: seat.rolls,
        line: seat.line,
        gained: seat.gained,
        total: this.totalOf(seat),
      })),
      yours: own
        ? { step: own.step, lines: own.lines, worth: own.lines.map((_, i) => worthOf(own.dice, i)) }
        : null,
    };
  }

  private totalOf({ lines }: Seat): number {
    return lines.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  }

  private roll(seat: Seat, held: number): void {
    seat.dice = Array.from({ length: DICE }, (_, index) =>
      held & (1 << index) ? seat.dice[index]! : Math.floor(this.context.random() * 6) + 1,
    );
    seat.held = held;
    seat.rolls++;
    seat.step++;
  }

  private mark(seat: Seat, line: number): void {
    seat.gained = worthOf(seat.dice, line);
    seat.lines[line] = seat.gained;
    seat.line = line;
    seat.step++;
  }

  private start(now: number): void {
    for (const seat of this.seats) {
      seat.rolls = 0;
      seat.line = null;
      seat.gained = 0;
      this.roll(seat, 0);
    }
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
  }

  /** Quem não marcou a tempo marca a melhor linha com os dados que tem. */
  private close(now: number): void {
    for (const seat of this.seats) if (seat.line === null) this.mark(seat, this.bestLine(seat));
    this.phase = 'reveal';
    const isLast = this.round + 1 === this.rounds;
    this.deadline = now + (isLast ? FINAL_MS : REVEAL_MS);
    if (!isLast) return;
    const best = Math.max(...this.seats.map((seat) => this.totalOf(seat)));
    for (const seat of this.seats) {
      const total = this.totalOf(seat);
      const isWin = this.seats.length > 1 && total === best;
      this.awardParts(seat.id, isWin ? { dice: total, win: WIN } : { dice: total });
      this.tally.add(seat.id, 'place', this.seats.filter((other) => this.totalOf(other) > total).length + 1); // prettier-ignore
    }
    this.endRound();
  }

  private bestLine({ dice, lines }: Seat): number {
    const open = lines.flatMap((value, line) => (value === null ? [line] : []));
    const gain = (line: number) => worthOf(dice, line) - USUAL[line]!;
    return open.sort((a, b) => gain(b) - gain(a))[0]!;
  }

  /** Marca o que já está bom. Senão, guarda o número que mais aparece, ou a sequência quase pronta. */
  private suggest(seat: Seat): number {
    const line = this.bestLine(seat);
    const { dice, lines, rolls } = seat;
    if (rolls === YACHT.rolls || worthOf(dice, line) >= 20) return YACHT.score + line;
    const countOf = (face: number) => dice.filter((die) => die === face).length;
    const run = [1, 2].map((low) => {
      const faces = new Set(dice.filter((die) => die >= low && die < low + DICE));
      return dice.map((die, index) => faces.has(die) && dice.indexOf(die) === index);
    });
    const straight = run.find((keeps) => keeps.filter(Boolean).length >= 4);
    const wanted = [1, 2, 3, 4, 5, 6].sort(
      (a, b) =>
        countOf(b) + (lines[b - 1] === null ? 0.5 : 0) - countOf(a) - (lines[a - 1] === null ? 0.5 : 0) || b - a, // prettier-ignore
    )[0]!;
    const keeps =
      straight && lines[STRAIGHT] === null ? straight : dice.map((die) => die === wanted);
    const mask = keeps.reduce((sum, isKept, index) => sum + (isKept ? 1 << index : 0), 0);
    return mask === ALL ? YACHT.score + line : mask;
  }
}
