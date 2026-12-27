import { CHAIR_SPOTS, type ChairsView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const DANCE_MIN_MS = 3_000;
const DANCE_SPREAD_MS = 5_000;
const SHOW_MS = 3_000;
const REVEAL_MS = 7_000;
/** Quem tentou sentar com a música tocando sai atrasado. */
const EARLY_MS = 1_200;
/** Um em cada tantos sai por música: com a sala cheia, a rodada não fica longa. */
const OUT_SHARE = 4;
const FIRST = 100;

/** A música para, e falta cadeira. Quem fica em pé sai. */
export class ChairsGame extends Game {
  private round = 0;
  private step = 0;
  private phase: ChairsView['phase'] = 'dancing';
  private alive: string[] = [];
  /** A colocação de quem já saiu. */
  private readonly places = new Map<string, number>();
  /** Lugares com cadeira e quem sentou em cada um. */
  private chairs = new Map<number, string | null>();
  private readonly early = new Set<string>();
  private stoppedAt = 0;

  constructor(context: GameContext, now: number) {
    super(context);
    this.build(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step) return;
    if (!this.alive.includes(playerId)) return;
    if (this.phase === 'dancing') {
      this.early.add(playerId);
      return;
    }
    if (this.phase !== 'sitting' || this.isSeated(playerId)) return;
    if (this.early.has(playerId) && now < this.stoppedAt + EARLY_MS) return;
    if (this.chairs.get(action.option) !== null) return;
    this.chairs.set(action.option, playerId);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'sitting' || !this.alive.includes(id) || this.isSeated(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 600, 1_800),
      action: () => {
        const free = [...this.chairs].filter(([, owner]) => owner === null).map(([spot]) => spot);
        return { type: 'choose', round: this.step, option: this.shuffle(free)[0] ?? 0 };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'sitting') return;
    const isFull = [...this.chairs.values()].every((owner) => owner !== null);
    const standing = this.alive.filter((id) => this.context.isActive(id) && !this.isSeated(id));
    if (isFull || !standing.length) this.stand(now);
  }

  override advance(now: number): void {
    if (this.phase === 'dancing') {
      this.phase = 'sitting';
      this.stoppedAt = now;
      this.deadline = now + this.answerMs;
    } else if (this.phase === 'sitting') this.stand(now);
    else if (this.phase === 'showing') {
      if (this.alive.length > 1) this.dance(now);
      else this.close(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.build(now);
    }
  }

  override view(viewer: string | null, now: number): ChairsView {
    return {
      id: 'chairs',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // O tempo entregaria quando a música para.
      remainingMs: this.phase === 'dancing' ? null : this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      alive: this.alive,
      places: [...this.places].map(([playerId, place]) => ({ playerId, place })),
      count: this.chairs.size,
      // Com a música tocando, ninguém sabe onde as cadeiras vão ficar.
      chairs:
        this.phase === 'dancing'
          ? []
          : [...this.chairs].map(([spot, playerId]) => ({ spot, playerId })),
      early: [...this.early],
    };
  }

  private isSeated(playerId: string): boolean {
    return [...this.chairs.values()].includes(playerId);
  }

  private build(now: number): void {
    this.alive = this.shuffle(this.context.players);
    this.places.clear();
    this.dance(now);
  }

  private dance(now: number): void {
    this.step++;
    this.early.clear();
    const count = this.alive.length - Math.max(1, Math.floor(this.alive.length / OUT_SHARE));
    const spots = this.shuffle([...Array(CHAIR_SPOTS).keys()]).slice(0, count);
    this.chairs = new Map(spots.sort((a, b) => a - b).map((spot) => [spot, null]));
    this.phase = 'dancing';
    this.deadline = now + DANCE_MIN_MS + Math.floor(this.context.random() * DANCE_SPREAD_MS);
  }

  /** Sai quem ficou em pé. Se ninguém sentou, todos saem empatados em último. */
  private stand(now: number): void {
    const seated = this.alive.filter((id) => this.isSeated(id));
    const place = seated.length ? seated.length + 1 : this.alive.length;
    for (const id of this.alive) if (!seated.includes(id)) this.places.set(id, place);
    this.alive = seated;
    if (seated.length === 1) this.places.set(seated[0]!, 1);
    this.phase = 'showing';
    this.deadline = now + SHOW_MS;
  }

  private close(now: number): void {
    const last = this.context.players.length - 1;
    for (const [id, place] of this.places) {
      this.award(
        id,
        Math.round((FIRST * (last + 1 - place)) / last),
        place === 1 ? 'win' : 'place',
      );
      this.tally.add(id, 'place', place);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
