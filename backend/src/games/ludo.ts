import { LUDO, type GameAction, type LudoTable, type LudoView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
const FIRST = 100;
const SEATS = 4;
/** Entre a vez de uma pessoa e a da outra: o dado aparece, e a peça anda casa por casa. */
const DIE_MS = 900;
const HOP_MS = 150;
const REST_MS = 500;
/** Seis ou captura dá mais uma jogada, até este limite de seguidas. */
const MAX_ROLLS = 3;
/** Voltas da mesa. Depois disso, vence quem estiver mais perto do fim. */
const MAX_LAPS = 45;
const IDLE_MISSES = 2;
const IDLE_MS = 1_500;

/** A casa da volta, igual para todos os cantos. Nula na base e no caminho final. */
export const cellOf = (corner: number, progress: number) =>
  progress < 0 || progress >= LUDO.track ? null : (corner * 10 + progress) % LUDO.track;
/** Nas casas de saída, ninguém é capturado. */
const isSafe = (cell: number) => cell % 10 === 0;

/** Mesas de até quatro, o mais iguais possível. Duas pessoas ficam em cantos opostos. */
export function seatsFor(count: number): number[] {
  const tables = Math.ceil(count / SEATS);
  return Array.from({ length: tables }, (_, index) => Math.floor((count + index) / tables));
}

interface Seat {
  readonly id: string;
  readonly corner: number;
  tokens: number[];
  misses: number;
}

interface Table {
  readonly seats: readonly Seat[];
  step: number;
  phase: LudoTable['phase'];
  turn: number;
  /** Jogadas de dado seguidas de quem está na vez. */
  rolls: number;
  turns: number;
  die: number | null;
  options: number[];
  move: LudoTable['move'];
  places: number[] | null;
  deadline: number;
}

export class LudoGame extends Game {
  private phase: LudoView['phase'] = 'playing';
  private readonly tables: readonly Table[];

  constructor(context: GameContext, now: number) {
    super(context);
    const waiting = this.shuffle(context.players);
    this.tables = seatsFor(waiting.length).map((count) => {
      const seats = waiting.splice(0, count).map((id, index) => ({
        id,
        corner: count === 2 ? index * 2 : index,
        tokens: [0, ...Array<number>(LUDO.tokens - 1).fill(-1)],
        misses: 0,
      }));
      return {
        seats,
        step: 0,
        phase: 'rolling',
        turn: 0,
        rolls: 0,
        turns: 0,
        die: null,
        options: [],
        move: null,
        places: null,
        deadline: now + this.answerMs,
      };
    });
    this.settle(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const table = this.tableOf(playerId);
    if (action.type !== 'choose' || this.phase !== 'playing' || !table) return;
    const seat = table.seats[table.turn]!;
    if (action.round !== table.step || seat.id !== playerId) return;
    if (table.phase === 'rolling' && action.option === LUDO.roll) this.roll(table, now);
    else if (table.phase === 'moving' && table.options.includes(action.option))
      this.move(table, action.option, now);
    else return;
    seat.misses = 0;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const table = this.tableOf(id);
    if (this.phase !== 'playing' || !table || table.seats[table.turn]!.id !== id) return null;
    if (table.phase !== 'rolling' && table.phase !== 'moving') return null;
    const isRolling = table.phase === 'rolling';
    return {
      key: `${table.step}`,
      delayMs: this.think(skill, isRolling ? 500 : 900, 900),
      action: () => ({
        type: 'choose',
        round: table.step,
        option: isRolling ? LUDO.roll : this.suggest(table),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    const open = this.tables.filter(({ phase }) => phase !== 'over');
    if (open.length) this.deadline = Math.min(...open.map(({ deadline }) => deadline));
    else this.close(now);
  }

  override hurry(now: number): void {
    if (this.phase !== 'playing') return;
    for (const table of this.tables)
      if (table.phase !== 'over')
        table.deadline = this.awayDeadline(table.seats[table.turn]!.id, table.deadline, now);
    this.settle(now);
  }

  override advance(now: number): void {
    if (this.phase === 'reveal') {
      this.finished = true;
      return;
    }
    for (const table of this.tables)
      if (table.phase !== 'over' && table.deadline <= now) this.expire(table, now);
    this.settle(now);
  }

  override view(viewer: string | null, now: number): LudoView {
    return {
      id: 'ludo',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // Cada mesa tem o seu tempo.
      remainingMs: this.phase === 'reveal' ? this.remaining(now) : null,
      tables: this.tables.map((table) => ({
        seats: table.seats.map(({ id, corner, tokens }) => ({ playerId: id, corner, tokens })),
        step: table.step,
        phase: table.phase,
        turn: table.turn,
        die: table.die,
        options: table.options,
        move: table.move,
        places: table.places,
        remainingMs: Math.max(0, table.deadline - now),
      })),
    };
  }

  private tableOf(playerId: string): Table | undefined {
    return this.tables.find(({ seats }) => seats.some(({ id }) => id === playerId));
  }

  private roll(table: Table, now: number): void {
    const { tokens } = table.seats[table.turn]!;
    const die = Math.floor(this.context.random() * 6) + 1;
    table.die = die;
    table.rolls++;
    table.move = null;
    table.options = tokens.flatMap((progress, token) =>
      progress < 0 ? (die === 6 ? [token] : []) : progress < LUDO.goal ? [token] : [],
    );
    // Duas peças juntas dão na mesma: não há o que escolher.
    const isSame = new Set(table.options.map((token) => tokens[token])).size === 1;
    if (isSame) this.move(table, table.options[0]!, now);
    else if (table.options.length) this.open(table, 'moving', now + this.timeOfSeat(table));
    else this.open(table, 'moved', now + DIE_MS + REST_MS);
  }

  private move(table: Table, token: number, now: number): void {
    const seat = table.seats[table.turn]!;
    const from = seat.tokens[token]!;
    const to = from < 0 ? 0 : Math.min(LUDO.goal, from + table.die!);
    seat.tokens = seat.tokens.with(token, to);
    const cell = cellOf(seat.corner, to);
    const hits =
      cell === null || isSafe(cell)
        ? []
        : table.seats.flatMap((other, index) =>
            other === seat
              ? []
              : other.tokens.flatMap((progress, rival) =>
                  cellOf(other.corner, progress) === cell
                    ? [{ seat: index, token: rival, from: progress }]
                    : [],
                ),
          );
    for (const hit of hits) {
      const other = table.seats[hit.seat]!;
      other.tokens = other.tokens.with(hit.token, -1);
    }
    this.tally.add(seat.id, 'caught', hits.length);
    table.move = { seat: table.turn, token, from, to, hits };
    table.options = [];
    this.open(table, 'moved', now + DIE_MS + Math.max(1, to - from) * HOP_MS + REST_MS);
  }

  /** O tempo da etapa acabou. */
  private expire(table: Table, now: number): void {
    if (table.phase === 'moved') return this.next(table, now);
    table.seats[table.turn]!.misses++;
    if (table.phase === 'rolling') this.roll(table, now);
    else this.move(table, this.suggest(table), now);
  }

  private next(table: Table, now: number): void {
    const { tokens } = table.seats[table.turn]!;
    if (tokens.every((progress) => progress === LUDO.goal)) return this.finish(table);
    const isAgain = table.die === 6 || !!table.move?.hits.length;
    if (!isAgain || table.rolls >= MAX_ROLLS) {
      table.turn = (table.turn + 1) % table.seats.length;
      table.rolls = 0;
      if (++table.turns >= MAX_LAPS * table.seats.length) return this.finish(table);
    }
    table.die = null;
    table.move = null;
    this.open(table, 'rolling', now + this.timeOfSeat(table));
  }

  private timeOfSeat({ seats, turn }: Table): number {
    return seats[turn]!.misses < IDLE_MISSES ? this.answerMs : IDLE_MS;
  }

  private open(table: Table, phase: Table['phase'], deadline: number): void {
    table.phase = phase;
    table.step++;
    table.deadline = deadline;
  }

  private finish(table: Table): void {
    const { seats } = table;
    const walked = ({ tokens }: Seat) => tokens.reduce((sum, progress) => sum + progress, 0);
    const ranked = [...seats].sort((a, b) => walked(b) - walked(a));
    table.places = ranked.map((seat) => seats.indexOf(seat));
    table.phase = 'over';
    table.step++;
    ranked.forEach(({ id }, place) => {
      const last = seats.length - 1;
      this.award(id, Math.round((FIRST * (last - place)) / last), place ? 'place' : 'win');
      this.tally.add(id, 'place', place + 1);
    });
  }

  private close(now: number): void {
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** Captura se der, tira a peça da base, foge de quem vem atrás e, sem nada disso, leva a da frente. */
  private suggest({ seats, turn, die, options }: Table): number {
    const seat = seats[turn]!;
    const rivals = seats.filter((other) => other !== seat);
    const rate = (token: number) => {
      const from = seat.tokens[token]!;
      const to = from < 0 ? 0 : Math.min(LUDO.goal, from + die!);
      const [before, after] = [cellOf(seat.corner, from), cellOf(seat.corner, to)];
      const isThere = (cell: number | null) =>
        cell !== null &&
        !isSafe(cell) &&
        rivals.some(({ corner, tokens }) => tokens.some((item) => cellOf(corner, item) === cell));
      const isChased = (cell: number | null) =>
        cell !== null &&
        !isSafe(cell) &&
        [1, 2, 3, 4, 5, 6].some((gap) => isThere((cell - gap + LUDO.track) % LUDO.track));
      return (
        (isThere(after) ? 50 : 0) +
        (from < 0 ? 30 : 0) +
        (to === LUDO.goal ? 25 : 0) +
        (isChased(before) ? 12 : 0) -
        (isChased(after) ? 12 : 0) +
        from / 10
      );
    };
    return options.reduce((best, token) => (rate(token) > rate(best) ? token : best));
  }
}
