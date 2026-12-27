import {
  AVATARS,
  MEMORY_PAIRS,
  type Avatar,
  type GameAction,
  type MemoryView,
} from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

/** Tempo para todos verem o par antes de ele desvirar. */
const SHOW_MS = 1_800;
const REVEAL_MS = 8_000;
const PER_PAIR = 50;
/** No solo, cada erro diminui o valor dos próximos pares. */
const SOLO_PAIR = 100;
const SOLO_MISS = 4;
const SOLO_MIN = 20;

/** Pares virados para baixo, um jogador por vez. Quem acerta joga de novo. */
export class MemoryGame extends Game {
  private readonly faces: Avatar[];
  private readonly owners: (string | null)[];
  private phase: MemoryView['phase'] = 'playing';
  private turn: string;
  private open: number[] = [];
  private misses = 0;
  /** Cartas que todos já viram. */
  private readonly known = new Set<number>();
  /** Vezes seguidas em que ninguém jogou: a partida não pode ficar aberta para sempre. */
  private idle = 0;

  constructor(context: GameContext, now: number) {
    super(context);
    const chosen = this.shuffle(AVATARS).slice(0, MEMORY_PAIRS);
    this.faces = this.shuffle([...chosen, ...chosen]);
    this.owners = this.faces.map(() => null);
    this.turn = this.shuffle(context.players)[0]!;
    this.deadline = now + this.answerMs;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'flip' || this.phase !== 'playing' || playerId !== this.turn) return;
    const { card } = action;
    if (this.owners[card] !== null || this.open.includes(card)) return;
    this.idle = 0;
    this.open.push(card);
    this.known.add(card);
    if (this.open.length === 1) return;
    if (this.faces[this.open[0]!] === this.faces[card]) this.keepPair(now);
    else {
      this.misses++;
      this.phase = 'showing';
      this.deadline = now + SHOW_MS;
    }
  }

  /** Só lembra das cartas que já foram viradas na mesa. */
  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || id !== this.turn) return null;
    const hidden = this.faces.flatMap((_, card) =>
      this.owners[card] === null && !this.open.includes(card) ? [card] : [],
    );
    const pairOf = (card: number) =>
      hidden.find(
        (other) =>
          other !== card && this.known.has(other) && this.faces[other] === this.faces[card],
      );
    const [first] = this.open;
    const remembered =
      first === undefined
        ? hidden.find((card) => this.known.has(card) && pairOf(card) !== undefined)
        : pairOf(first);
    return {
      key: `${this.misses}-${hidden.length}`,
      delayMs: this.think(skill, 900, 1_600),
      action: () => ({
        type: 'flip',
        card:
          remembered !== undefined && this.chance(skill) ? remembered : this.shuffle(hidden)[0]!,
      }),
    };
  }

  override settle(now: number): void {
    const { players, isActive } = this.context;
    if (this.phase === 'playing' && !isActive(this.turn) && players.some(isActive)) this.pass(now);
  }

  override advance(now: number): void {
    if (this.phase === 'reveal') this.finished = true;
    else if (this.phase === 'showing') this.pass(now);
    else if (++this.idle >= this.context.players.length * 2) this.finish(now);
    else this.pass(now);
  }

  override view(viewer: string | null, now: number): MemoryView {
    return {
      id: 'memory',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      turn: this.phase === 'reveal' ? null : this.turn,
      // A figura de uma carta virada não sai do servidor.
      cards: this.faces.map((face, index) => ({
        face:
          this.phase === 'reveal' || this.owners[index] !== null || this.open.includes(index)
            ? face
            : null,
        ownerId: this.owners[index]!,
      })),
      pairs: this.context.players.map((playerId) => ({
        playerId,
        pairs: this.owners.filter((owner) => owner === playerId).length / 2,
        points: this.points.get(playerId)!,
      })),
    };
  }

  private keepPair(now: number): void {
    for (const card of this.open) this.owners[card] = this.turn;
    this.tally.add(this.turn, 'pairs', 1);
    this.open = [];
    const solo = this.context.players.length === 1;
    this.award(
      this.turn,
      solo ? Math.max(SOLO_MIN, SOLO_PAIR - this.misses * SOLO_MISS) : PER_PAIR,
      'pairs',
    );
    if (this.owners.includes(null)) this.deadline = now + this.answerMs;
    else this.finish(now);
  }

  private pass(now: number): void {
    const { players, isActive } = this.context;
    const start = players.indexOf(this.turn);
    const order = players.map((_, index) => players[(start + index + 1) % players.length]!);
    this.turn = order.find(isActive) ?? order[0]!;
    this.open = [];
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
  }

  private finish(now: number): void {
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
