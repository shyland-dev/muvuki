import {
  INKS,
  type EscapeClue,
  type EscapeLock,
  type EscapeView,
  type GameAction,
} from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';

const REVEAL_MS = 8_000;
/** Chutar tem de custar mais que perguntar aos outros. */
const PENALTY_MS = 15_000;
const PER_LOCK = 25;
const PER_ESCAPE = 100;
const SYMBOLS = 8;
const COLORS = INKS.pt.length;
const DOORS = 8;

interface Puzzle {
  readonly lock: EscapeLock;
  readonly clues: readonly EscapeClue[];
  readonly answer: readonly number[];
}

/** Todos juntos contra o relógio: um cadeado de cada tipo, e cada pista em um aparelho só. */
export class EscapeGame extends Game {
  private round = 0;
  private phase: EscapeView['phase'] = 'searching';
  private puzzles: readonly Puzzle[] = [];
  private opened = 0;
  private step = 1;
  /** Quem tem cada pista do cadeado atual. */
  private readonly holders = new Map<EscapeClue, string>();
  private lastTry: EscapeView['lastTry'] = null;
  private won: boolean | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.lockUp(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'combo' || this.phase !== 'searching' || action.round !== this.step) return;
    const isRight = String(action.values) === String(this.puzzle.answer);
    this.tally.add(playerId, 'right', isRight ? 1 : 0, 1);
    if (!isRight) {
      this.lastTry = { playerId, values: action.values };
      this.deadline -= PENALTY_MS;
      if (this.deadline <= now) this.end(false, now);
      return;
    }
    for (const id of this.context.players) this.award(id, PER_LOCK, 'mission');
    this.opened++;
    this.step++;
    if (this.opened === this.puzzles.length) this.end(true, now);
    else this.dealClues();
  }

  /** As pistas de quem caiu passam para quem ficou. */
  override settle(): void {
    if (this.phase !== 'searching') return;
    const active = this.active;
    let turn = 0;
    if (active.length)
      for (const [clue, id] of this.holders)
        if (!this.context.isActive(id)) this.holders.set(clue, active[turn++ % active.length]!);
  }

  override advance(now: number): void {
    if (this.phase === 'searching') this.end(false, now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.lockUp(now);
    }
  }

  override view(viewer: string | null, now: number): EscapeView {
    return {
      id: 'escape',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      opened: this.opened,
      locks: this.puzzles.length,
      lock: this.puzzle.lock,
      clues: [...this.holders].filter(([, id]) => id === viewer).map(([clue]) => clue),
      lastTry: this.lastTry,
      won: this.won,
    };
  }

  private get active(): string[] {
    return this.context.players.filter((id) => this.context.isActive(id));
  }

  private get puzzle(): Puzzle {
    return this.puzzles[Math.min(this.opened, this.puzzles.length - 1)]!;
  }

  private lockUp(now: number): void {
    this.puzzles = this.shuffle([this.code(), this.order(), this.doors(), this.sum()]);
    this.phase = 'searching';
    this.opened = 0;
    this.step++;
    this.won = null;
    this.deadline = now + this.answerMs;
    this.dealClues();
  }

  private dealClues(): void {
    this.lastTry = null;
    this.holders.clear();
    const active = this.active;
    const players = this.shuffle(active.length ? active : this.context.players);
    this.shuffle(this.puzzle.clues).forEach((clue, index) =>
      this.holders.set(clue, players[index % players.length]!),
    );
  }

  private end(won: boolean, now: number): void {
    this.won = won;
    this.holders.clear();
    for (const id of this.context.players) {
      if (won) this.award(id, PER_ESCAPE, 'win');
      this.tally.add(id, 'opened', this.opened, this.puzzles.length);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private roll(size: number): number {
    return Math.floor(this.context.random() * size);
  }

  /** Símbolos diferentes, em ordem sorteada. */
  private symbols(count: number): number[] {
    return this.shuffle(Array.from({ length: SYMBOLS }, (_, index) => index)).slice(0, count);
  }

  /** Cada número depende do anterior: ninguém resolve sozinho. */
  private code(): Puzzle {
    const answer = Array.from({ length: 4 }, () => this.roll(10));
    return {
      lock: { kind: 'code' },
      answer,
      clues: answer.map((value, position) =>
        position
          ? { kind: 'step', position, delta: value - answer[position - 1]! }
          : { kind: 'digit', position, value },
      ),
    };
  }

  private order(): Puzzle {
    const right = this.symbols(4);
    const symbols = this.shuffle(right);
    return {
      lock: { kind: 'order', symbols },
      answer: right.map((symbol) => symbols.indexOf(symbol)),
      clues: right.map((symbol, index) =>
        index ? { kind: 'after', symbol, previous: right[index - 1]! } : { kind: 'first', symbol },
      ),
    };
  }

  /** As pistas dizem o que a porta não é. Sobra uma só. */
  private doors(): Puzzle {
    const symbols = this.symbols(4);
    const all = Array.from({ length: COLORS }, (_, ink) => ink).flatMap((ink) =>
      symbols.map((symbol) => ({ ink, symbol })),
    );
    const doors = this.shuffle(all).slice(0, DOORS);
    const right = this.roll(DOORS);
    const { ink: rightInk, symbol: rightSymbol } = doors[right]!;
    const inks = new Set(doors.map(({ ink }) => ink).filter((ink) => ink !== rightInk));
    const rest = doors.filter(({ ink, symbol }) => ink === rightInk && symbol !== rightSymbol);
    return {
      lock: { kind: 'doors', doors },
      answer: [right],
      clues: [
        ...[...inks].map((ink): EscapeClue => ({ kind: 'notInk', ink })),
        ...rest.map(({ symbol }): EscapeClue => ({ kind: 'notSymbol', symbol })),
      ],
    };
  }

  private sum(): Puzzle {
    const symbols = this.symbols(3);
    const values = symbols.map(() => 4 + this.roll(27));
    const total = values.reduce((sum, value) => sum + value, 0);
    return {
      lock: { kind: 'sum', symbols },
      answer: [Math.floor(total / 10), total % 10],
      clues: symbols.map((symbol, index) => ({ kind: 'worth', symbol, value: values[index]! })),
    };
  }
}
