import {
  TYCOON,
  type BoardFrame,
  type GameAction,
  type TycoonCell,
  type TycoonView,
} from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
export const TYCOON_FRAME_MS = 350;
/** Tempo para ler os aluguéis depois que todos param. */
const READ_MS = 2_200;
const { salary, gift, tax, rent } = TYCOON;
const BEST = 100;

type Cell = { -readonly [K in keyof TycoonCell]: TycoonCell[K] };

/** Os cantos são especiais, e os terrenos ficam mais caros ao longo da volta. */
export const buildCity = (): Cell[] =>
  Array.from({ length: TYCOON.cells }, (_, index) => {
    const kind = ({ 0: 'start', 6: 'gift', 10: 'tax', 16: 'gift' } as const)[index] ?? 'lot';
    return {
      kind,
      price: kind === 'lot' ? 50 + index * 6 - (index % 5) : 0,
      owner: null,
      level: 0,
    };
  });

const upgradeOf = (cell: TycoonCell) => Math.round(cell.price / 2);

export class TycoonGame extends Game {
  private round = 0;
  private step = 0;
  private phase: TycoonView['phase'] = 'choosing';
  private readonly cells = buildCity();
  private readonly money: Map<string, number>;
  private readonly places: Map<string, number>;
  private readonly changes = new Map<string, number>();
  private steps = new Map<string, readonly number[]>();
  private readonly picks = new Map<string, number>();
  private offers = new Map<string, { cell: number; price: number }>();
  private readonly answers = new Map<string, boolean>();
  private frames: BoardFrame[] = [];
  private rents: TycoonView['rents'][number][] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.money = new Map(context.players.map((id) => [id, TYCOON.money]));
    this.places = new Map(context.players.map((id) => [id, 0]));
    this.open(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step || action.option > 1) return;
    if (this.phase === 'choosing' && !this.picks.has(playerId))
      this.picks.set(playerId, action.option);
    else if (this.phase === 'buying' && this.offers.has(playerId) && !this.answers.has(playerId))
      this.answers.set(playerId, action.option === 1);
    else return;
    this.settle(now);
  }

  /** Os melhores preferem terreno livre e compram sempre que podem. */
  override robotMove(id: string, skill: number): RobotMove | null {
    const isChoosing = this.phase === 'choosing' && !this.picks.has(id);
    const isBuying = this.phase === 'buying' && this.offers.has(id) && !this.answers.has(id);
    if (!isChoosing && !isBuying) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_000, 2_500),
      action: () => {
        const free = this.steps
          .get(id)!
          .findIndex((step) => this.cells[this.after(id, step)]!.owner === null);
        const smart = isBuying ? 1 : Math.max(0, free);
        const option = this.chance(skill) ? smart : Math.floor(this.context.random() * 2);
        return { type: 'choose', round: this.step, option };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase === 'choosing' && this.everyoneIn(this.picks)) this.move(now);
    else if (this.phase === 'buying') {
      const waiting = [...this.offers.keys()].filter((id) => this.context.isActive(id));
      if (waiting.length && waiting.every((id) => this.answers.has(id))) this.sell(now);
    }
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.move(now);
    else if (this.phase === 'moving') this.offer(now);
    else if (this.phase === 'buying') this.sell(now);
    else this.finished = true;
  }

  override view(viewer: string | null, now: number): TycoonView {
    const { players } = this.context;
    const id = viewer ?? '';
    return {
      id: 'tycoon',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      cells: this.cells,
      frames: this.frames,
      ready: players.filter((player) =>
        this.phase === 'buying'
          ? !this.offers.has(player) || this.answers.has(player)
          : this.picks.has(player),
      ),
      rents: this.rents,
      yourMoney: this.money.get(id) ?? null,
      yourChange: this.changes.get(id) ?? 0,
      yourSteps: this.steps.get(id) ?? [],
      yourPick: this.picks.get(id) ?? null,
      yourOffer:
        this.phase === 'buying' && !this.answers.has(id) ? (this.offers.get(id) ?? null) : null,
      fortunes:
        this.phase === 'reveal'
          ? players
              .map((playerId) => ({ playerId, worth: this.worth(playerId) }))
              .sort((a, b) => b.worth - a.worth)
          : [],
    };
  }

  private after(id: string, steps: number): number {
    return (this.places.get(id)! + steps) % TYCOON.cells;
  }

  /** Imóveis valem o que custaram. */
  private worth(id: string): number {
    return this.cells
      .filter((cell) => cell.owner === id)
      .reduce(
        (total, cell) => total + cell.price + (cell.level - 1) * upgradeOf(cell),
        this.money.get(id)!,
      );
  }

  private frame(): BoardFrame {
    return [...this.places].map(([playerId, cell]) => ({ playerId, cell }));
  }

  /** Ninguém fica devendo: quem não tem tudo paga o que tem. */
  private earn(id: string, amount: number): number {
    const change = Math.max(-this.money.get(id)!, amount);
    this.money.set(id, this.money.get(id)! + change);
    this.changes.set(id, (this.changes.get(id) ?? 0) + change);
    return Math.abs(change);
  }

  private move(now: number): void {
    // Quem não escolheu anda o primeiro número.
    const left = new Map(
      this.context.players.map((id) => [id, this.steps.get(id)![this.picks.get(id) ?? 0]!]),
    );
    this.frames = [this.frame()];
    while ([...left.values()].some((steps) => steps > 0)) {
      for (const [id, steps] of left) {
        if (!steps) continue;
        left.set(id, steps - 1);
        this.places.set(id, this.after(id, 1));
        if (this.places.get(id) === 0) this.earn(id, salary);
      }
      this.frames.push(this.frame());
    }
    for (const [id, place] of this.places) {
      const cell = this.cells[place]!;
      if (cell.kind === 'gift') this.earn(id, gift);
      if (cell.kind === 'tax') this.earn(id, -tax);
      if (!cell.owner || cell.owner === id) continue;
      const amount = this.earn(id, -Math.round(cell.price * rent * cell.level));
      this.earn(cell.owner, amount);
      this.rents.push({ from: id, to: cell.owner, amount });
    }
    this.phase = 'moving';
    this.deadline = now + this.frames.length * TYCOON_FRAME_MS + READ_MS;
  }

  private offer(now: number): void {
    this.offers = new Map();
    this.answers.clear();
    for (const [id, place] of this.places) {
      const cell = this.cells[place]!;
      if (cell.kind !== 'lot' || (cell.owner && cell.owner !== id)) continue;
      if (cell.level === TYCOON.maxLevel) continue;
      const price = cell.owner ? upgradeOf(cell) : cell.price;
      if (price <= this.money.get(id)!) this.offers.set(id, { cell: place, price });
    }
    if (!this.offers.size) return this.next(now);
    this.step++;
    this.frames = [this.frame()];
    this.phase = 'buying';
    this.deadline = now + this.answerMs;
  }

  /** Dois querem o mesmo terreno? Fica com quem tem menos dinheiro. */
  private sell(now: number): void {
    const buyers = this.shuffle([...this.offers].filter(([id]) => this.answers.get(id)));
    buyers.sort(([a], [b]) => this.money.get(a)! - this.money.get(b)!);
    const sold = new Set<number>();
    for (const [id, { cell: place, price }] of buyers) {
      if (sold.has(place)) continue;
      sold.add(place);
      const cell = this.cells[place]!;
      this.earn(id, -price);
      if (!cell.owner) this.tally.add(id, 'bought', 1);
      cell.owner = id;
      cell.level++;
    }
    this.next(now);
  }

  private next(now: number): void {
    if (this.round + 1 < this.rounds) {
      this.round++;
      return this.open(now);
    }
    const best = Math.max(1, ...this.context.players.map((id) => this.worth(id)));
    for (const id of this.context.players)
      this.award(id, Math.round((BEST * this.worth(id)) / best), 'money');
    this.endRound();
    this.frames = [this.frame()];
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private open(now: number): void {
    this.step++;
    this.picks.clear();
    this.changes.clear();
    this.rents = [];
    const numbers = Array.from({ length: TYCOON.highest }, (_, index) => index + 1);
    this.steps = new Map(
      this.context.players.map((id) => [id, this.shuffle(numbers).slice(0, 2).sort()]),
    );
    this.frames = [this.frame()];
    this.phase = 'choosing';
    this.deadline = now + this.answerMs;
  }
}
