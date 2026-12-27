import { BRIDGE, type BridgeSide, type BridgeView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const SHOW_MS = 2_500;
const REVEAL_MS = 7_000;
const MAX_STEPS = 25;
const WAIT = 2;
/** Por ordem de chegada. */
const PLACES = [100, 75, 50];
const PER_DISCOVERY = 10;
const PER_ROW = 5;

interface Walker {
  row: number;
  side: BridgeSide;
  fell: boolean;
  waits: number;
  place: number | null;
}

/** Todos pulam ao mesmo tempo. Quem erra volta ao começo, e quem vem atrás aprende olhando. */
export class BridgeGame extends Game {
  private round = 0;
  private step = 0;
  private stepOfRound = 0;
  private phase: BridgeView['phase'] = 'choosing';
  private safe: BridgeSide[] = [];
  /** Vidros em que alguém já pulou: é o que os robôs podem lembrar. */
  private readonly tried = new Set<number>();
  private readonly crossed = new Set<number>();
  private readonly walkers = new Map<string, Walker>();
  private readonly choices = new Map<string, 0 | 1 | 2>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.build(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'choosing' || action.round !== this.step) return;
    const walker = this.walkers.get(playerId);
    if (!walker || walker.place !== null || this.choices.has(playerId)) return;
    if (action.option > WAIT || (action.option === WAIT && !walker.waits)) return;
    this.choices.set(playerId, action.option as 0 | 1 | 2);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const walker = this.walkers.get(id)!;
    if (this.phase !== 'choosing' || walker.place !== null || this.choices.has(id)) return null;
    const next = walker.row + 1;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 800, 2_500),
      action: () => {
        const isKnown = this.tried.has(next);
        const remembers = isKnown && this.chance(skill);
        const waits = !isKnown && walker.waits > 0 && this.chance(0.25);
        const option = remembers ? this.safe[next]! : this.chance(0.5) ? 0 : 1;
        return { type: 'choose', round: this.step, option: waits ? WAIT : option };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'choosing') return;
    const arrived = [...this.walkers].filter(([, { place }]) => place !== null).map(([id]) => id);
    if (this.everyoneIn(new Set([...arrived, ...this.choices.keys()]))) this.jump(now);
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.jump(now);
    else if (this.phase === 'showing') this.next(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.build(now);
    }
  }

  override view(viewer: string | null, now: number): BridgeView {
    return {
      id: 'bridge',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      walkers: [...this.walkers].map(([playerId, walker]) => ({ playerId, ...walker })),
      decided: this.phase === 'choosing' ? [...this.choices.keys()] : [],
      yourChoice: (viewer === null ? null : this.choices.get(viewer)) ?? null,
    };
  }

  private build(now: number): void {
    this.safe = Array.from({ length: BRIDGE.length }, () => (this.chance(0.5) ? 0 : 1));
    this.tried.clear();
    this.crossed.clear();
    this.stepOfRound = 0;
    for (const id of this.context.players)
      this.walkers.set(id, { row: -1, side: 0, fell: false, waits: BRIDGE.waits, place: null });
    this.ask(now);
  }

  private ask(now: number): void {
    this.step++;
    this.stepOfRound++;
    this.choices.clear();
    this.phase = 'choosing';
    this.deadline = now + this.answerMs;
  }

  private jump(now: number): void {
    const landed: number[] = [];
    // Quem chega no mesmo pulo divide a mesma posição.
    const place = [...this.walkers.values()].filter((walker) => walker.place !== null).length + 1;
    for (const [id, walker] of this.walkers) {
      const choice = this.choices.get(id);
      if (walker.place !== null || choice === undefined) continue;
      if (choice === WAIT) {
        walker.waits--;
        continue;
      }
      walker.row++;
      // O último pulo é para a terra firme.
      if (walker.row === BRIDGE.length) {
        walker.place = place;
        this.award(id, PLACES[place - 1] ?? 0, 'win');
        continue;
      }
      walker.side = choice;
      walker.fell = this.safe[walker.row] !== choice;
      this.tried.add(walker.row);
      this.tally.add(id, 'right', walker.fell ? 0 : 1, 1);
      if (walker.fell) continue;
      if (!this.crossed.has(walker.row)) this.award(id, PER_DISCOVERY, 'bonus');
      landed.push(walker.row);
    }
    for (const row of landed) this.crossed.add(row);
    this.phase = 'showing';
    this.deadline = now + SHOW_MS;
  }

  private next(now: number): void {
    const walkers = [...this.walkers.values()];
    const arrived = walkers.filter((walker) => walker.place !== null).length;
    const goal = Math.min(PLACES.length, Math.ceil(walkers.length / 2));
    for (const walker of walkers) {
      if (walker.fell) walker.row = -1;
      walker.fell = false;
    }
    if (arrived < goal && this.stepOfRound < MAX_STEPS) return this.ask(now);
    for (const [id, walker] of this.walkers)
      if (walker.place === null) this.award(id, (walker.row + 1) * PER_ROW, 'cells');
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
