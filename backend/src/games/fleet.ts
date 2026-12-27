import { FLEET, type FleetView, type GameAction, type Sea, type Team } from '@muvuki/shared';
import { Game, splitTeams, type GameContext, type RobotMove, type Sides } from './game.ts';

const REVEAL_MS = 9_000;
const SHOW_MS = 4_000;
const PER_HIT = 10;
const PER_SUNK = 20;
const PER_WIN = 100;
const SHIPS = [4, 3, 2, 2] as const;
const { columns, rows } = FLEET;
const SIZE = columns * rows;
/** Menos que isso por time, e a partida com pouca gente demoraria demais. */
const FEWEST_SHOTS = 3;
/** Vezes seguidas sem nenhum tiro, até a rodada acabar. */
const MAX_IDLE = 3;

interface Fleet {
  readonly ships: number[][];
  readonly shots: Set<number>;
}

/** Navios sem se encostar. Sorteia de novo a posição que não serve: sempre sobra lugar para quatro. */
export function placeShips(random: () => number): number[][] {
  const ships: number[][] = [];
  const blocked = new Set<number>();
  while (ships.length < SHIPS.length) {
    const length = SHIPS[ships.length]!;
    const isVertical = random() < 0.5;
    const x = Math.floor(random() * (columns - (isVertical ? 0 : length - 1)));
    const y = Math.floor(random() * (rows - (isVertical ? length - 1 : 0)));
    const cells = Array.from({ length }, (_, i) =>
      isVertical ? (y + i) * columns + x : y * columns + x + i,
    );
    if (cells.some((cell) => blocked.has(cell))) continue;
    ships.push(cells);
    for (const cell of cells)
      for (const dx of [-1, 0, 1])
        for (const dy of [-1, 0, 1]) {
          const column = (cell % columns) + dx;
          if (column >= 0 && column < columns) blocked.add(cell + dy * columns + dx);
        }
  }
  return ships;
}

/** Dois times, dois mares. Cada pessoa mira, e todos os tiros caem juntos. */
export class FleetGame extends Game {
  private readonly sides: Sides;
  private round = 0;
  private step = 0;
  private phase: FleetView['phase'] = 'aiming';
  private fleets!: [Fleet, Fleet];
  private readonly aims = new Map<string, number[]>();
  private last: [number[], number[]] = [[], []];
  private winner: Team | null = null;
  private idle = 0;

  constructor(context: GameContext, now: number) {
    super(context);
    this.sides = splitTeams(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'aiming' || action.round !== this.step) return;
    if (action.option >= SIZE || !this.isFree(playerId, action.option)) return;
    const aims = this.aims.get(playerId)!;
    if (aims.length === this.shotsOf(playerId)) return;
    aims.push(action.option);
    this.settle(now);
  }

  /** Perto de um acerto que ainda não afundou ou, sem ele, em qualquer lugar. */
  override robotMove(id: string, skill: number): RobotMove | null {
    const count = this.aims.get(id)!.length;
    if (this.phase !== 'aiming' || count === this.shotsOf(id)) return null;
    return {
      key: `${this.step}-${count}`,
      delayMs: this.think(skill, 800, 2_000),
      action: () => {
        const free = this.shuffle(Array.from({ length: SIZE }, (_, cell) => cell)).filter((cell) =>
          this.isFree(id, cell),
        );
        const { ships, shots } = this.fleets[this.teamOf(id) ? 0 : 1];
        const wounded = ships
          .filter((ship) => !ship.every((cell) => shots.has(cell)))
          .flatMap((ship) => ship.filter((cell) => shots.has(cell)));
        const near = free.filter((cell) =>
          wounded.some(
            (hit) =>
              Math.abs((hit % columns) - (cell % columns)) +
                Math.abs(Math.floor(hit / columns) - Math.floor(cell / columns)) ===
              1,
          ),
        );
        const option = (this.chance(skill) ? near[0] : undefined) ?? free[0] ?? 0;
        return { type: 'choose', round: this.step, option };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'aiming') return;
    const active = this.context.players.filter((id) => this.context.isActive(id));
    if (active.length && active.every((id) => this.isReady(id))) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'aiming') this.fire(now);
    else if (this.phase === 'showing') {
      const [first, second] = [this.left(0), this.left(1)];
      if (!first || !second || this.idle === MAX_IDLE)
        this.close(first === second ? null : first > second ? 0 : 1, now);
      else this.open(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): FleetView {
    const team = this.isPlaying(viewer) ? this.teamOf(viewer) : null;
    return {
      id: 'fleet',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      sides: this.sides,
      seas: [this.seaOf(0, team), this.seaOf(1, team)],
      aims:
        team === null
          ? []
          : this.sides[team].flatMap((playerId) =>
              this.aims.get(playerId)!.map((cell) => ({ playerId, cell })),
            ),
      ready: this.context.players.filter((id) => this.isReady(id)),
      yourShots: this.isPlaying(viewer) ? this.shotsOf(viewer) : 0,
      last: this.last,
      winner: this.winner,
    };
  }

  private teamOf(playerId: string): Team {
    return this.sides[1].includes(playerId) ? 1 : 0;
  }

  /** Os dois times dão o mesmo número de tiros, com qualquer divisão. */
  private shotsOf(playerId: string): number {
    const side = this.sides[this.teamOf(playerId)];
    const total = Math.max(this.sides[0].length, this.sides[1].length, FEWEST_SHOTS);
    const extra = side.indexOf(playerId) < total % side.length ? 1 : 0;
    return Math.floor(total / side.length) + extra;
  }

  private isReady(playerId: string): boolean {
    return this.aims.get(playerId)!.length === this.shotsOf(playerId);
  }

  /** Nem o que já foi atingido nem o que alguém do time já mirou. */
  private isFree(playerId: string, cell: number): boolean {
    const team = this.teamOf(playerId);
    return (
      !this.fleets[team ? 0 : 1].shots.has(cell) &&
      !this.sides[team].some((id) => this.aims.get(id)!.includes(cell))
    );
  }

  private isSunk(team: Team, ship: readonly number[]): boolean {
    return ship.every((cell) => this.fleets[team].shots.has(cell));
  }

  private left(team: Team): number {
    return this.fleets[team].ships.filter((ship) => !this.isSunk(team, ship)).length;
  }

  private seaOf(team: Team, viewerTeam: Team | null): Sea {
    const { ships, shots } = this.fleets[team];
    const seesAll = this.phase === 'reveal' || viewerTeam === team;
    return {
      shots: [...shots].map((cell) => ({ cell, hit: ships.some((ship) => ship.includes(cell)) })),
      ships: ships
        .map((cells) => ({ cells, sunk: this.isSunk(team, cells) }))
        .filter(({ sunk }) => seesAll || sunk),
      left: this.left(team),
    };
  }

  private fire(now: number): void {
    this.last = [[], []];
    this.idle = [...this.aims.values()].some((cells) => cells.length) ? 0 : this.idle + 1;
    for (const [id, cells] of this.aims) {
      const target: Team = this.teamOf(id) ? 0 : 1;
      const { ships, shots } = this.fleets[target];
      for (const cell of cells) {
        const ship = ships.find((item) => item.includes(cell));
        shots.add(cell);
        this.last[target].push(cell);
        this.tally.add(id, 'right', ship ? 1 : 0, 1);
        if (ship) this.award(id, PER_HIT + (this.isSunk(target, ship) ? PER_SUNK : 0), 'hits');
      }
    }
    this.phase = 'showing';
    this.deadline = now + SHOW_MS;
  }

  private open(now: number): void {
    this.step++;
    for (const id of this.context.players) this.aims.set(id, []);
    this.last = [[], []];
    this.phase = 'aiming';
    this.deadline = now + this.answerMs;
  }

  private close(winner: Team | null, now: number): void {
    this.winner = winner;
    if (winner !== null) for (const id of this.sides[winner]) this.award(id, PER_WIN, 'win');
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    const fleet = (): Fleet => ({ ships: placeShips(this.context.random), shots: new Set() });
    this.fleets = [fleet(), fleet()];
    this.winner = null;
    this.idle = 0;
    this.open(now);
  }
}
