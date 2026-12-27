import { TREASURE, type GameAction, type TreasureFact, type TreasureView } from '@muvuki/shared';
import { Game, shuffle, type GameContext } from './game.ts';

const REVEAL_MS = 8_000;
const PER_ISLAND = 40;
const PER_SHOVEL = 20;
const SEEDS = 9;
const FEWEST_FACTS = 4;
const { columns, rows, lake, shovels } = TREASURE;
const SIZE = columns * rows;
const CELLS = Array.from({ length: SIZE }, (_, cell) => cell);
const xOf = (cell: number) => cell % columns;
const yOf = (cell: number) => Math.floor(cell / columns);
const stepsBetween = (a: number, b: number) =>
  Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b));
const areNear = (a: number, b: number) =>
  a !== b && Math.abs(xOf(a) - xOf(b)) < 2 && Math.abs(yOf(a) - yOf(b)) < 2;

export interface Island {
  readonly terrain: readonly number[];
  readonly landmarks: readonly number[];
  readonly treasure: number;
  readonly facts: readonly TreasureFact[];
}

type Place = Pick<Island, 'terrain' | 'landmarks'>;

export function isTrue(fact: TreasureFact, cell: number, { terrain, landmarks }: Place): boolean {
  if (fact.kind === 'distance') return stepsBetween(cell, landmarks[fact.landmark]!) === fact.steps;
  if (fact.kind === 'half')
    return [
      yOf(cell) < rows / 2,
      xOf(cell) >= columns / 2,
      yOf(cell) >= rows / 2,
      xOf(cell) < columns / 2,
    ][fact.side]!;
  if (fact.kind === 'terrain') return (terrain[cell] === fact.terrain) !== fact.not;
  const isNear = CELLS.some((other) => terrain[other] === fact.terrain && areNear(cell, other));
  return isNear !== fact.not;
}

/** O tesouro nunca está no lago. */
export const candidates = (facts: readonly TreasureFact[], place: Place) =>
  CELLS.filter(
    (cell) => place.terrain[cell] !== lake && facts.every((fact) => isTrue(fact, cell, place)),
  );

function allFacts(treasure: number, place: Place): TreasureFact[] {
  const facts: TreasureFact[] = [0, 1, 2, 3].map((side) => ({ kind: 'half', side }));
  for (const terrain of [0, 1, 2, 3])
    for (const not of [false, true]) {
      if (terrain !== lake) facts.push({ kind: 'terrain', terrain, not });
      facts.push({ kind: 'near', terrain, not });
    }
  place.landmarks.forEach((cell, landmark) =>
    facts.push({ kind: 'distance', landmark, steps: stepsBetween(cell, treasure) }),
  );
  return facts.filter((fact) => isTrue(fact, treasure, place));
}

/** Uma ilha em que as pistas, todas juntas, só servem em uma casa. */
export function buildIsland(players: number, random: () => number): Island {
  const count = Math.max(players, FEWEST_FACTS);
  for (;;) {
    const seeds = shuffle(CELLS, random).slice(0, SEEDS);
    const terrain = CELLS.map((cell) => {
      const distances = seeds.map((seed) => stepsBetween(seed, cell));
      return distances.indexOf(Math.min(...distances)) % 4;
    });
    const land = shuffle(
      CELLS.filter((cell) => terrain[cell] !== lake),
      random,
    );
    const [treasure, ...landmarks] = land.slice(0, 4) as [number, ...number[]];
    const place = { terrain, landmarks };
    let pool = shuffle(allFacts(treasure, place), random);
    const facts: TreasureFact[] = [];
    let left = candidates([], place).length;
    // Cada pista corta mais ou menos a mesma proporção, para nenhuma resolver sozinha.
    while (left > 1 && pool.length && facts.length < count) {
      const goal = left ** (1 - 1 / (count - facts.length));
      const sizes = new Map(
        pool.map((fact) => [fact, candidates([...facts, fact], place).length] as const),
      );
      const [fact] = [...pool].sort(
        (a, b) => Math.abs(sizes.get(a)! - goal) - Math.abs(sizes.get(b)! - goal),
      );
      facts.push(fact!);
      left = sizes.get(fact!)!;
      pool = pool.filter((item) => item !== fact);
    }
    // Com muita gente, as que sobram confirmam as outras.
    facts.push(...pool.slice(0, count - facts.length));
    if (left === 1 && facts.length === count) return { ...place, treasure, facts };
  }
}

/** Todos ganham ou perdem juntos: as pistas estão espalhadas pelos aparelhos. */
export class TreasureGame extends Game {
  private round = 0;
  private step = 0;
  private phase: TreasureView['phase'] = 'searching';
  private island!: Island;
  private hands = new Map<string, TreasureFact[]>();
  private dug: number[] = [];
  private readonly votes = new Map<string, number>();
  private won: boolean | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'searching' || action.round !== this.step)
      return;
    const { option } = action;
    if (this.island.terrain[option] === undefined || this.island.terrain[option] === lake) return;
    if (this.dug.includes(option)) return;
    // Votar de novo na mesma casa retira o voto.
    if (this.votes.get(playerId) === option) this.votes.delete(playerId);
    else this.votes.set(playerId, option);
    this.settle(now);
  }

  override settle(now: number): void {
    if (this.phase === 'searching' && this.everyoneIn(this.votes)) this.dig(now);
  }

  override advance(now: number): void {
    if (this.phase === 'searching') this.close(false, now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): TreasureView {
    return {
      id: 'treasure',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      terrain: this.island.terrain,
      landmarks: this.island.landmarks,
      dug: this.dug,
      shovels: this.shovels,
      votes: [...this.votes].map(([playerId, cell]) => ({ playerId, cell })),
      yourFacts: this.hands.get(viewer ?? '') ?? [],
      treasure: this.phase === 'reveal' ? this.island.treasure : null,
      won: this.won,
    };
  }

  private get shovels(): number {
    return shovels - this.dug.length;
  }

  /** Cava a casa mais votada. No empate, a que recebeu votos antes. */
  private dig(now: number): void {
    const votes = [...this.votes.values()];
    const count = (cell: number) => votes.filter((vote) => vote === cell).length;
    const cell = votes.reduce((best, vote) => (count(vote) > count(best) ? vote : best));
    if (cell === this.island.treasure) return this.close(true, now);
    this.dug.push(cell);
    this.votes.clear();
    this.step++;
    if (!this.shovels) this.close(false, now);
  }

  private close(won: boolean, now: number): void {
    this.won = won;
    for (const id of this.context.players) {
      if (won) this.award(id, PER_ISLAND + this.shovels * PER_SHOVEL, 'win');
      this.tally.add(id, 'right', won ? 1 : 0, 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    const { players, random } = this.context;
    this.island = buildIsland(players.length, random);
    const order = this.shuffle(players);
    this.hands = new Map(order.map((id) => [id, []]));
    this.island.facts.forEach((fact, index) =>
      this.hands.get(order[index % order.length]!)!.push(fact),
    );
    this.dug = [];
    this.votes.clear();
    this.won = null;
    this.step++;
    this.phase = 'searching';
    this.deadline = now + this.answerMs;
  }
}
