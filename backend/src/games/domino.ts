import type { DominoTile, DominoView, GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
const HAND = 7;
const PER_WIN = 100;
const BEST_LOSER = 60;
/** Quem não tem peça compra até este tanto antes de passar. */
const MAX_DRAW = 3;

export const pips = (hand: readonly DominoTile[]) =>
  hand.reduce((total, { a, b }) => total + a + b, 0);

export class DominoGame extends Game {
  private round = 0;
  private step = 0;
  private phase: DominoView['phase'] = 'playing';
  private chain: DominoTile[] = [];
  private pile: DominoTile[] = [];
  private hands = new Map<string, DominoTile[]>();
  private turn = 0;
  private events: DominoView['events'][number][] = [];
  private winner: string | null = null;
  private blocked = false;
  private readonly order: string[];

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = this.shuffle(context.players);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing') return;
    if (action.round !== this.step || playerId !== this.current) return;
    const index = Math.floor(action.option / 2);
    const isRight = action.option % 2 === 1;
    const tile = this.hands.get(playerId)![index];
    if (!tile || !this.fits(tile)[isRight ? 1 : 0]) return;
    this.play(index, isRight, now);
  }

  /** Os melhores soltam primeiro as peças pesadas. */
  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || id !== this.current) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_000, 2_500),
      action: () => ({ type: 'choose', round: this.step, option: this.suggest(skill) }),
    };
  }

  override settle(): void {}

  protected override get awaited(): string | null {
    return this.phase === 'playing' ? this.current : null;
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      const option = this.suggest(0);
      this.play(Math.floor(option / 2), option % 2 === 1, now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): DominoView {
    const isYourTurn = this.phase === 'playing' && viewer === this.current;
    return {
      id: 'domino',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      chain: this.chain,
      turn: this.current,
      pile: this.pile.length,
      hands: this.order.map((playerId) => ({
        playerId,
        count: this.hands.get(playerId)!.length,
      })),
      events: this.events,
      yourHand: (this.hands.get(viewer ?? '') ?? []).map((tile) => {
        const [left, right] = isYourTurn ? this.fits(tile) : [false, false];
        return { ...tile, left, right };
      }),
      winner: this.winner,
      blocked: this.blocked,
    };
  }

  private get current(): string {
    return this.order[this.turn]!;
  }

  /** Em que pontas a peça encaixa. A primeira conta como ponta esquerda. */
  private fits({ a, b }: DominoTile): readonly [boolean, boolean] {
    if (!this.chain.length) return [true, false];
    const left = this.chain[0]!.a;
    const right = this.chain.at(-1)!.b;
    return [a === left || b === left, a === right || b === right];
  }

  private canPlay(playerId: string): boolean {
    return this.hands.get(playerId)!.some((tile) => this.fits(tile).includes(true));
  }

  private suggest(skill: number): number {
    const options = this.hands
      .get(this.current)!
      .flatMap((tile, index) =>
        this.fits(tile).flatMap((fits, side) => (fits ? [{ option: index * 2 + side, tile }] : [])),
      );
    const heavy = [...options].sort((x, y) => pips([y.tile]) - pips([x.tile]));
    return (this.chance(skill) ? heavy : this.shuffle(options))[0]!.option;
  }

  private play(index: number, isRight: boolean, now: number): void {
    const playerId = this.current;
    const hand = this.hands.get(playerId)!;
    const [tile] = hand.splice(index, 1);
    const { a, b } = tile!;
    const flipped = { a: b, b: a };
    if (!this.chain.length) this.chain.push(tile!);
    else if (isRight) this.chain.push(a === this.chain.at(-1)!.b ? tile! : flipped);
    else this.chain.unshift(b === this.chain[0]!.a ? tile! : flipped);
    this.tally.add(playerId, 'dominoes', 1);
    if (!hand.length) this.close(playerId, now);
    else this.next(now);
  }

  /** Passa a vez até alguém que possa jogar. Comprar e passar acontecem sozinhos. */
  private next(now: number): void {
    this.events = [];
    for (let count = 0; count < this.order.length; count++) {
      this.turn = (this.turn + 1) % this.order.length;
      const playerId = this.current;
      let drew = 0;
      while (!this.canPlay(playerId) && this.pile.length && drew < MAX_DRAW) {
        this.hands.get(playerId)!.push(this.pile.pop()!);
        drew++;
      }
      const passed = !this.canPlay(playerId);
      if (drew || passed) this.events.push({ playerId, drew, passed });
      if (!passed) return this.open(now);
    }
    // Ninguém tem peça. Com monte, a volta recomeça até ele acabar.
    if (this.pile.length) return this.next(now);
    this.blocked = true;
    const [best] = [...this.order].sort(
      (a, b) => pips(this.hands.get(a)!) - pips(this.hands.get(b)!),
    );
    this.close(best!, now);
  }

  private open(now: number): void {
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private close(winner: string, now: number): void {
    this.winner = winner;
    for (const [id, hand] of this.hands) {
      const points = id === winner ? PER_WIN : Math.max(0, BEST_LOSER - pips(hand));
      this.award(id, points, id === winner ? 'win' : 'hand');
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** Até quatro pessoas, o dominó comum. Com mais gente, vai até o nove. */
  private start(now: number): void {
    const count = this.order.length;
    const highest = count > 4 ? 9 : 6;
    const tiles: DominoTile[] = [];
    for (let a = 0; a <= highest; a++) for (let b = a; b <= highest; b++) tiles.push({ a, b });
    const pile = this.shuffle(tiles);
    const size = Math.min(HAND, Math.floor((pile.length - 4) / count));
    this.hands = new Map(this.order.map((id) => [id, pile.splice(0, size)]));
    this.pile = pile;
    this.chain = [];
    this.events = [];
    this.winner = null;
    this.blocked = false;
    this.turn = this.round % count;
    this.phase = 'playing';
    this.open(now);
  }
}
