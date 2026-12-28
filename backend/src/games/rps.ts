import type { GameAction, Hand, RpsView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const SHOW_MS = 3_500;
const REVEAL_MS = 7_000;
const TARGET = 2;
const PER_PAIR = 30;
const PER_TITLE = 100;
const PER_FAN = 20;

interface Pair {
  readonly players: readonly [string, string];
  readonly score: [number, number];
  readonly hands: [Hand | null, Hand | null];
  winner: 0 | 1 | 'draw' | null;
}

/** Quem leva: papel ganha de pedra, tesoura de papel e pedra de tesoura. Quem não escolheu perde. */
export function beats(first: Hand | null, second: Hand | null): 0 | 1 | 'draw' {
  if (first === second) return 'draw';
  if (first === null) return 1;
  if (second === null) return 0;
  return (first - second + 3) % 3 === 1 ? 0 : 1;
}

/** Mata-mata com todos os confrontos ao mesmo tempo. Quem perde leva a torcida para o vencedor. */
export class RpsGame extends Game {
  private round = 0;
  private step = 0;
  private phase: RpsView['phase'] = 'choosing';
  private pairs: Pair[] = [];
  private resting: string | null = null;
  private crews = new Map<string, string[]>();
  private champion: string | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'choosing') return;
    if (action.round !== this.step || action.option > 2) return;
    const pair = this.pairOf(playerId);
    if (!pair) return;
    const seat = pair.players.indexOf(playerId);
    if (pair.hands[seat] !== null) return;
    pair.hands[seat] = action.option as Hand;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const pair = this.pairOf(id);
    if (this.phase !== 'choosing' || !pair || pair.hands[pair.players.indexOf(id)] !== null)
      return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 800, 2_500),
      action: () => ({
        type: 'choose',
        round: this.step,
        option: Math.floor(this.context.random() * 3),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'choosing') return;
    const open = this.pairs.filter((pair) => !this.isOver(pair));
    const missing = open.flatMap((pair) => pair.players.filter((_, i) => pair.hands[i] === null));
    // Com todos fora, espera o prazo em vez de decidir sozinho.
    const everyoneLeft = !this.context.players.some((id) => this.context.isActive(id));
    if (everyoneLeft || missing.some((id) => this.context.isActive(id))) return;
    this.show(now);
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.show(now);
    else if (this.phase === 'showing') this.next(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): RpsView {
    const isSecret = this.phase === 'choosing';
    const pair = viewer === null ? undefined : this.pairOf(viewer);
    return {
      id: 'rps',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      target: TARGET,
      pairs: this.pairs.map(({ players, score, hands, winner }) => ({
        players,
        score,
        ready: [hands[0] !== null, hands[1] !== null],
        hands: isSecret && winner === null ? [null, null] : hands,
        winner,
      })),
      resting: this.resting,
      crews: [...this.crews].map(([playerId, fans]) => ({ playerId, fans })),
      yourHand: pair ? pair.hands[pair.players.indexOf(viewer!)]! : null,
      champion: this.champion,
    };
  }

  private pairOf(playerId: string): Pair | undefined {
    return this.pairs.find((pair) => pair.players.includes(playerId) && !this.isOver(pair));
  }

  private isOver(pair: Pair): boolean {
    return pair.score.includes(TARGET);
  }

  private show(now: number): void {
    for (const pair of this.pairs) {
      if (this.isOver(pair)) continue;
      const [first, second] = pair.hands;
      // Com os dois fora, o acaso decide, para o campeonato não parar.
      const isEmpty = first === null && second === null;
      pair.winner = isEmpty ? (this.chance(0.5) ? 0 : 1) : beats(first, second);
      if (pair.winner === 'draw') continue;
      pair.score[pair.winner]++;
      if (!this.isOver(pair)) continue;
      const [winner, loser] = pair.winner ? [...pair.players].reverse() : pair.players;
      this.award(winner!, PER_PAIR, 'win');
      this.tally.add(winner!, 'duels', 1, 1);
      this.tally.add(loser!, 'duels', 0, 1);
      this.crews.get(winner!)!.push(loser!, ...this.crews.get(loser!)!);
      this.crews.delete(loser!);
    }
    this.phase = 'showing';
    this.deadline = now + SHOW_MS;
  }

  private next(now: number): void {
    const [champion] = this.crews.keys();
    if (this.crews.size === 1) {
      this.champion = champion!;
      this.award(champion!, PER_TITLE, 'win');
      for (const fan of this.crews.get(champion!)!) this.award(fan, PER_FAN, 'crowd');
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
      return;
    }
    if (this.pairs.every((pair) => this.isOver(pair))) this.draw();
    else
      for (const pair of this.pairs)
        if (!this.isOver(pair)) {
          pair.hands.fill(null);
          pair.winner = null;
        }
    this.open(now);
  }

  private open(now: number): void {
    this.step++;
    this.phase = 'choosing';
    this.deadline = now + this.answerMs;
  }

  /** Sorteia os confrontos entre os que continuam. Quem folgou por último não folga de novo. */
  private draw(): void {
    const rested = this.resting;
    const alive = this.shuffle([...this.crews.keys()]).sort(
      (a, b) => Number(b === rested) - Number(a === rested),
    );
    this.resting = alive.length % 2 ? alive.pop()! : null;
    this.pairs = [];
    while (alive.length)
      this.pairs.push({
        players: [alive.shift()!, alive.shift()!],
        score: [0, 0],
        hands: [null, null],
        winner: null,
      });
  }

  private start(now: number): void {
    this.crews = new Map(this.context.players.map((id) => [id, []]));
    this.champion = null;
    this.resting = null;
    this.draw();
    this.open(now);
  }
}
