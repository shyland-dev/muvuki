import type { GameAction, TapsView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const WAIT_MS = 4_000;
/** Folga para a última contagem de cada aparelho chegar. */
const GRACE_MS = 700;
const REVEAL_MS = 7_000;
/** Ninguém toca mais rápido que isso, nem com vários dedos. */
const MAX_PER_SECOND = 25;
const POINTS_PER_RATE = 10;
const MAX_POINTS = 150;
const WINNER_BONUS = 25;

/** Corrida de toques: o aparelho conta e o servidor confere se é possível. */
export class TapsGame extends Game {
  private round = 0;
  private phase: TapsView['phase'] = 'waiting';
  private startedAt = 0;
  private readonly counts = new Map<string, number>();
  private roundPoints: ReadonlyMap<string, number> | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'taps' || this.phase !== 'go' || action.round !== this.round + 1) return;
    const elapsed = Math.min(now - this.startedAt, this.answerMs);
    const possible = Math.ceil((elapsed / 1_000) * MAX_PER_SECOND);
    const count = Math.min(action.count, possible);
    this.counts.set(playerId, Math.max(count, this.counts.get(playerId)!));
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'go') return null;
    const count = this.counts.get(id)!;
    return {
      key: `${this.round}-${count}`,
      delayMs: 1_000,
      action: () => ({
        type: 'taps',
        round: this.round + 1,
        count: count + Math.round(3 + skill * 6 + this.context.random() * 2),
      }),
    };
  }

  /** Só o tempo encerra a corrida. */
  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'waiting') {
      this.phase = 'go';
      this.startedAt = now;
      this.deadline = now + this.answerMs + GRACE_MS;
    } else if (this.phase === 'go') {
      this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) {
      this.finished = true;
    } else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): TapsView {
    const grace = this.phase === 'go' ? GRACE_MS : 0;
    return {
      id: 'taps',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: Math.max(0, this.remaining(now) - grace),
      round: this.round + 1,
      rounds: this.rounds,
      racers: this.context.players.map((playerId) => ({
        playerId,
        count: this.counts.get(playerId)!,
        points: this.roundPoints?.get(playerId) ?? null,
      })),
    };
  }

  private start(now: number): void {
    this.phase = 'waiting';
    this.roundPoints = null;
    for (const id of this.context.players) this.counts.set(id, 0);
    this.deadline = now + WAIT_MS;
  }

  private grade(): void {
    const best = Math.max(...this.counts.values());
    this.roundPoints = new Map(
      [...this.counts].map(([playerId, count]) => {
        const rate = count / (this.answerMs / 1_000);
        const winner = this.context.players.length > 1 && count > 0 && count === best;
        const points = this.awardParts(playerId, {
          taps: Math.min(MAX_POINTS, Math.round(rate * POINTS_PER_RATE)),
          bonus: winner ? WINNER_BONUS : 0,
        });
        this.tally.add(playerId, 'taps', count);
        if (winner) this.tally.add(playerId, 'firsts', 1);
        return [playerId, points];
      }),
    );
  }
}
