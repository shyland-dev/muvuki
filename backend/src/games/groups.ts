import type { GameAction, GroupsView } from '@muvuki/shared';
import { Game, shuffle, type GameContext, type RobotMove } from './game.ts';
import { GROUP_SETS, type GroupSet } from './group-sets.ts';

const REVEAL_MS = 14_000;
const PER_GROUP = 40;
const GROUPS = 4;
const SIZE = 4;
const LIVES = 4;
/** Sorteios até aceitar um tabuleiro com menos pegadinhas. */
const PATIENCE = 400;

export interface GroupsPuzzle {
  readonly words: readonly string[];
  readonly names: readonly string[];
  /** O grupo de cada palavra. */
  readonly owners: readonly number[];
}

/** Só há um jeito de repartir as palavras em quatro grupos de quatro. */
export function hasOneAnswer(words: readonly string[], sets: readonly GroupSet[]): boolean {
  const options = words
    .map((word) => sets.flatMap(({ words }, index) => (words.includes(word) ? [index] : [])))
    .sort((a, b) => a.length - b.length);
  const room = sets.map(() => SIZE);
  let answers = 0;
  const place = (index: number): void => {
    if (index === options.length) answers++;
    else
      for (const group of options[index]!) {
        if (!room[group] || answers > 1) continue;
        room[group]!--;
        place(index + 1);
        room[group]!++;
      }
  };
  place(0);
  return answers === 1;
}

/** Quatro grupos com palavras que parecem caber em mais de um. */
export function createGroups(bank: readonly GroupSet[], random: () => number): GroupsPuzzle {
  for (let attempt = 0; ; attempt++) {
    const sets = shuffle(bank, random).slice(0, GROUPS);
    const chosen: { word: string; owner: number }[] = [];
    sets.forEach((set, owner) => {
      const free = set.words.filter((word) => !chosen.some((item) => item.word === word));
      for (const word of shuffle(free, random).slice(0, SIZE)) chosen.push({ word, owner });
    });
    const words = chosen.map(({ word }) => word);
    const traps = words.filter(
      (word) => sets.filter((set) => set.words.includes(word)).length > 1,
    ).length;
    const wanted = attempt < PATIENCE ? 2 : attempt < 2 * PATIENCE ? 1 : 0;
    if (words.length < GROUPS * SIZE || traps < wanted || !hasOneAnswer(words, sets)) continue;
    const mixed = shuffle(chosen, random);
    return {
      words: mixed.map(({ word }) => word),
      names: sets.map(({ name }) => name),
      owners: mixed.map(({ owner }) => owner),
    };
  }
}

interface Progress {
  readonly found: number[];
  readonly tried: number[][];
  mistakes: number;
  last: GroupsView['yourLast'];
}

/** Dezesseis palavras e quatro grupos escondidos. Todos procuram ao mesmo tempo, cada um no seu aparelho. */
export class GroupsGame extends Game {
  private round = 0;
  private phase: GroupsView['phase'] = 'playing';
  private puzzle!: GroupsPuzzle;
  /** Os grupos desta partida, para não repetir na rodada seguinte. */
  private readonly used = new Set<string>();
  private progress = new Map<string, Progress>();
  private readonly done = new Set<string>();
  private readonly earned = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'cells' || action.round !== this.round + 1) return;
    if (this.phase !== 'playing' || this.done.has(playerId)) return;
    const cells = [...new Set(action.values)].sort((a, b) => a - b);
    const progress = this.progress.get(playerId)!;
    const owners = cells.map((cell) => this.puzzle.owners[cell]);
    if (cells.length !== SIZE || owners.some((owner) => owner === undefined)) return;
    if (owners.some((owner) => progress.found.includes(owner!))) return;
    if (owners.every((owner) => owner === owners[0])) {
      progress.found.push(owners[0]!);
      progress.last = null;
      // O último grupo é o que sobrou.
      if (progress.found.length === GROUPS - 1)
        progress.found.push([0, 1, 2, 3].find((group) => !progress.found.includes(group))!);
    } else {
      if (progress.tried.some((tried) => tried.join() === cells.join())) return;
      progress.tried.push(cells);
      progress.mistakes++;
      const most = Math.max(...owners.map((owner) => owners.filter((o) => o === owner).length));
      progress.last = most === SIZE - 1 ? 'near' : 'wrong';
    }
    if (progress.found.length === GROUPS) this.register(playerId, now);
    if (progress.found.length === GROUPS || progress.mistakes === LIVES) this.done.add(playerId);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.done.has(id)) return null;
    const { found, mistakes } = this.progress.get(id)!;
    return {
      key: `${this.round}-${found.length}-${mistakes}`,
      delayMs: this.think(skill, 9_000, 20_000),
      action: () => {
        const cells = this.shuffle([...this.puzzle.words.keys()]).filter(
          (cell) => !found.includes(this.puzzle.owners[cell]!),
        );
        const group = this.puzzle.owners[cells[0]!];
        const right = cells.filter((cell) => this.puzzle.owners[cell] === group);
        return {
          type: 'cells',
          round: this.round + 1,
          values: this.chance(skill) ? right : cells.slice(0, SIZE),
        };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase === 'playing' && this.everyoneIn(this.done)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      const foundAll = (id: string) => this.progress.get(id)!.found.length === GROUPS;
      const bonuses = this.speedBonus(foundAll);
      for (const [id, { found }] of this.progress) {
        const right = found.length * PER_GROUP;
        this.earned.set(id, this.awardParts(id, { right, speed: bonuses.get(id) ?? 0 }));
        this.tally.add(id, 'right', found.length, GROUPS);
      }
      this.noteFirst(foundAll);
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): GroupsView {
    const yours = this.isPlaying(viewer) ? this.progress.get(viewer)! : null;
    return {
      id: 'groups',
      phase: this.phase,
      participating: yours !== null,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      words: this.puzzle.words,
      boards: [...this.progress].map(([playerId, { found, mistakes }]) => ({
        playerId,
        found: found.length,
        lives: LIVES - mistakes,
        timeMs: this.timeOf(playerId),
        points: this.phase === 'reveal' ? this.earned.get(playerId)! : null,
      })),
      yourFound: (yours?.found ?? []).map((group) => this.groupOf(group)),
      yourLast: yours?.last ?? null,
      yourTries: yours?.tried ?? [],
      solution: this.phase === 'reveal' ? [0, 1, 2, 3].map((group) => this.groupOf(group)) : null,
    };
  }

  private groupOf(group: number) {
    return {
      group,
      name: this.puzzle.names[group]!,
      cells: this.puzzle.owners.flatMap((owner, cell) => (owner === group ? [cell] : [])),
    };
  }

  private start(now: number): void {
    const bank = GROUP_SETS[this.context.language].filter(({ name }) => !this.used.has(name));
    this.puzzle = createGroups(bank, this.context.random);
    for (const name of this.puzzle.names) this.used.add(name);
    this.progress = new Map(
      this.context.players.map((id) => [id, { found: [], tried: [], mistakes: 0, last: null }]),
    );
    this.done.clear();
    this.earned.clear();
    this.phase = 'playing';
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
  }
}
