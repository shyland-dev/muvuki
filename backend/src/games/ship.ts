import { SHIP, type GameAction, type ShipView } from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';
import { SHIP_NAMES } from './ship-names.ts';

const REVEAL_MS = 5_000;
const HULL = 100;
const REPAIR = 25;
const WRONG = 4;
const EXPIRED = 8;
const PER_ORDER = 10;
const PER_SECTOR = 30;
const PER_TRIP = 100;
/** A cada setor, as ordens vencem um pouco antes. */
const FASTER_MS = 1_500;
const SHORTEST_MS = 6_000;

interface Control {
  readonly owner: string;
  readonly name: string;
  value: number | null;
}
interface Order {
  readonly id: number;
  readonly control: Control;
  readonly value: number | null;
  readonly deadline: number;
}

/** Cada um recebe ordens para o painel dos outros: só dá certo gritando. */
export class ShipGame extends Game {
  private round = 0;
  private phase: ShipView['phase'] = 'playing';
  private hull = HULL;
  private completed = 0;
  private lastOrder = 0;
  private won: boolean | null = null;
  private controls: Control[] = [];
  private readonly orders = new Map<string, Order>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing') return;
    const control = this.panelOf(playerId)[Math.floor(action.option / 10)];
    if (action.round !== this.round + 1 || !control) return;
    const value = action.option % 10 || null;
    // Botão não tem valor, e seletor precisa de um que mude alguma coisa.
    if ((control.value === null) !== (value === null)) return;
    if (value !== null && (value > SHIP.levels || value === control.value)) return;
    if (value !== null) control.value = value;
    const match = [...this.orders].find(
      ([, order]) => order.control === control && order.value === value,
    );
    if (!match) {
      this.damage(WRONG, now);
      return;
    }
    const [asker] = match;
    for (const id of new Set([asker, playerId])) this.award(id, PER_ORDER, 'mission');
    this.tally.add(playerId, 'repairs', 1);
    this.completed++;
    if (this.completed === this.goal) this.close(now);
    else {
      this.give(asker, now);
      this.settle(now);
    }
  }

  /** Uma ordem para o painel de quem caiu não teria como ser cumprida. */
  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    for (const id of this.context.players) {
      const order = this.orders.get(id);
      if (!this.context.isActive(id)) this.orders.delete(id);
      // Alguém pode ter deixado o seletor no valor pedido.
      else if (
        !order ||
        !this.context.isActive(order.control.owner) ||
        (order.value !== null && order.control.value === order.value)
      )
        this.give(id, now);
    }
    this.updateDeadline(now);
  }

  override advance(now: number): void {
    if (this.phase === 'reveal') {
      if (!this.won || this.round + 1 === this.rounds) this.finished = true;
      else {
        this.round++;
        this.start(now);
      }
      return;
    }
    for (const [id, order] of [...this.orders])
      if (order.deadline <= now) {
        this.orders.delete(id);
        this.damage(EXPIRED, now);
        if (this.won !== null) return;
      }
    this.settle(now);
  }

  override view(viewer: string | null, now: number): ShipView {
    const order = this.phase === 'playing' ? this.orders.get(viewer ?? '') : undefined;
    return {
      id: 'ship',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.phase === 'reveal' ? this.remaining(now) : null,
      round: this.round + 1,
      rounds: this.rounds,
      hull: this.hull,
      completed: this.completed,
      goal: this.goal,
      controls: this.isPlaying(viewer)
        ? this.panelOf(viewer).map(({ name, value }) => ({ name, value }))
        : [],
      order: order
        ? {
            id: order.id,
            name: order.control.name,
            value: order.value,
            remainingMs: Math.max(0, order.deadline - now),
          }
        : null,
      won: this.won,
    };
  }

  private get goal(): number {
    return 4 + this.context.players.length * 2 + this.round * 2;
  }

  private panelOf(playerId: string): Control[] {
    return this.controls.filter((control) => control.owner === playerId);
  }

  private damage(amount: number, now: number): void {
    this.hull = Math.max(0, this.hull - amount);
    if (!this.hull) this.close(now);
  }

  private give(playerId: string, now: number): void {
    const taken = new Set(
      [...this.orders].filter(([id]) => id !== playerId).map(([, order]) => order.control),
    );
    const last = this.orders.get(playerId)?.control;
    const free = this.controls.filter(
      (control) => control !== last && !taken.has(control) && this.context.isActive(control.owner),
    );
    const others = free.filter((control) => control.owner !== playerId);
    // De vez em quando a ordem é para o próprio painel, para ninguém gritar no automático.
    const control = this.shuffle(others.length && this.chance(0.85) ? others : free)[0];
    if (!control) {
      this.orders.delete(playerId);
      return;
    }
    const levels = Array.from({ length: SHIP.levels }, (_, index) => index + 1);
    this.orders.set(playerId, {
      id: ++this.lastOrder,
      control,
      value:
        control.value === null
          ? null
          : this.shuffle(levels.filter((level) => level !== control.value))[0]!,
      deadline: now + Math.max(SHORTEST_MS, this.answerMs - this.round * FASTER_MS),
    });
  }

  private updateDeadline(now: number): void {
    const deadlines = [...this.orders.values()].map((order) => order.deadline);
    // Com todos fora, a nave espera.
    this.deadline = deadlines.length ? Math.min(...deadlines) : now + this.answerMs;
  }

  private close(now: number): void {
    this.won = this.hull > 0;
    if (this.won) {
      const points = PER_SECTOR + (this.round + 1 === this.rounds ? PER_TRIP : 0);
      for (const id of this.context.players) this.award(id, points, 'win');
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** Painéis novos a cada setor. Metade é botão e metade é seletor. */
  private start(now: number): void {
    const { nouns, adjectives, join } = SHIP_NAMES[this.context.language];
    const names = this.shuffle(nouns.flatMap((noun) => adjectives.map((item) => join(noun, item))));
    this.controls = this.context.players.flatMap((owner) =>
      Array.from({ length: SHIP.controls }, (_, index) => ({
        owner,
        name: names.pop()!,
        value: index % 2 ? 1 + Math.floor(this.context.random() * SHIP.levels) : null,
      })),
    );
    if (this.round) this.hull = Math.min(HULL, this.hull + REPAIR);
    this.completed = 0;
    this.won = null;
    this.orders.clear();
    this.phase = 'playing';
    this.settle(now);
  }
}
