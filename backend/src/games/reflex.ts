import type { GameAction, ReflexView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const WAIT_MIN_MS = 2_000;
const WAIT_SPREAD_MS = 4_000;
const GO_MS = 3_000;
const REVEAL_MS = 5_000;
const FASTEST_BONUS = 25;
/** Mais rápido que isso não é reação humana: conta como queima de largada. */
const FASTEST_HUMAN_MS = 80;

export class ReflexGame extends Game {
  private round = 0;
  private phase: ReflexView['phase'] = 'waiting';
  /** Tempo de reação, ou nulo para quem tocou antes da hora. */
  private taps = new Map<string, number | null>();
  private result: ReflexView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.startRound(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (
      action.type !== 'tap' ||
      action.round !== this.round + 1 ||
      this.phase === 'reveal' ||
      this.taps.has(playerId)
    )
      return;
    const early =
      this.phase === 'waiting' ||
      action.reactionMs === null ||
      action.reactionMs < FASTEST_HUMAN_MS;
    this.taps.set(playerId, early ? null : Math.round(action.reactionMs));
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'go' || this.taps.has(id)) return null;
    const reactionMs = this.think(skill, 210, 420);
    return {
      key: `${this.round}`,
      delayMs: reactionMs,
      action: () => ({ type: 'tap', round: this.round + 1, reactionMs }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'reveal' || !this.everyoneIn(this.taps)) return;
    this.reveal(now);
  }

  override advance(now: number): void {
    if (this.phase === 'waiting') {
      this.phase = 'go';
      this.deadline = now + GO_MS;
    } else if (this.phase === 'go') {
      this.reveal(now);
    } else if (this.round + 1 === this.rounds) {
      this.finished = true;
    } else {
      this.round++;
      this.startRound(now);
    }
  }

  override view(viewer: string | null, now: number): ReflexView {
    return {
      id: 'reflex',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // Mostrar o tempo da espera entregaria a hora de tocar.
      remainingMs: this.phase === 'waiting' ? null : this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      tapped: [...this.taps.keys()],
      result: this.result,
    };
  }

  private startRound(now: number): void {
    this.phase = 'waiting';
    this.taps = new Map();
    this.result = null;
    this.deadline = now + WAIT_MIN_MS + Math.floor(this.context.random() * WAIT_SPREAD_MS);
  }

  private reveal(now: number): void {
    const times = [...this.taps.values()].filter((time) => time !== null);
    const best = Math.min(...times);
    this.result = this.context.players
      .map((playerId) => {
        const reactionMs = this.taps.get(playerId) ?? null;
        const falseStart = this.taps.has(playerId) && reactionMs === null;
        // 150 ms valem 100 pontos; 650 ms ou mais, zero.
        const speed =
          reactionMs === null
            ? 0
            : Math.round(Math.min(100, Math.max(0, 100 - (reactionMs - 150) / 5)));
        const bonus = this.context.players.length > 1 && reactionMs === best ? FASTEST_BONUS : 0;
        this.awardParts(playerId, { speed, bonus });
        if (reactionMs !== null) this.tally.add(playerId, 'reaction', reactionMs);
        if (falseStart) this.tally.add(playerId, 'falseStarts', 1);
        if (bonus) this.tally.add(playerId, 'firsts', 1);
        return { playerId, reactionMs, falseStart, points: speed + bonus };
      })
      .sort((a, b) => b.points - a.points);
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
