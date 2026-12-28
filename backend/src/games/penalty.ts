import { PENALTY, type GameAction, type PenaltyResult, type PenaltyView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 6_500;
const PRIZE = 50;
const KICKS = PENALTY.dive;
/** O chute alto passa pelo goleiro, mas às vezes passa também por cima do gol. */
const MISS = 0.35;

interface Plan {
  kick: number | null;
  dive: number | null;
}

/** O baixo só entra se o goleiro pular para outro lado. */
export function outcomeOf(kick: number, dive: number, isOver: boolean): PenaltyResult {
  if (kick < PENALTY.columns) return isOver ? 'missed' : 'goal';
  return kick - PENALTY.columns === dive ? 'saved' : 'goal';
}

export class PenaltyGame extends Game {
  private round = 0;
  private phase: PenaltyView['phase'] = 'choosing';
  private readonly order: readonly string[];
  private plans = new Map<string, Plan>();
  private results: (PenaltyResult | null)[] = [];
  private readonly totals: ReadonlyMap<string, { goals: number; saves: number }>;

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = this.shuffle(context.players);
    this.totals = new Map(context.players.map((id) => [id, { goals: 0, saves: 0 }]));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const plan = this.plans.get(playerId);
    if (action.type !== 'choose' || this.phase !== 'choosing' || !plan) return;
    const { option } = action;
    if (action.round !== this.round + 1 || option < 0 || option >= KICKS + PENALTY.columns) return;
    if (option < KICKS) plan.kick = option;
    else plan.dive = option - KICKS;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const plan = this.plans.get(id);
    if (this.phase !== 'choosing' || !plan || this.isReady(plan)) return null;
    const isKicking = plan.kick === null;
    return {
      key: `${this.round}-${isKicking}`,
      delayMs: this.think(skill, 900, 2_000),
      action: () => ({
        type: 'choose',
        round: this.round + 1,
        option: isKicking ? this.anyOf(KICKS) : KICKS + this.anyOf(PENALTY.columns),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'choosing') return;
    const ready = new Set(
      [...this.plans].filter(([, plan]) => this.isReady(plan)).map(([id]) => id),
    );
    if (this.everyoneIn(ready)) this.close(now);
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): PenaltyView {
    const isOpen = this.phase === 'reveal';
    const yours = viewer === null ? undefined : this.plans.get(viewer);
    return {
      id: 'penalty',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      ready: this.order.filter((id) => this.isReady(this.plans.get(id)!)),
      shots: this.order.map((kickerId, index) => {
        const keeperId = this.keeperOf(index);
        return {
          kickerId,
          keeperId,
          kick: isOpen ? this.plans.get(kickerId)!.kick : null,
          dive: isOpen ? this.plans.get(keeperId)!.dive : null,
          result: this.results[index] ?? null,
        };
      }),
      totals: this.context.players.map((playerId) => ({
        playerId,
        ...this.totals.get(playerId)!,
      })),
      yours: yours ? { ...yours } : null,
    };
  }

  private isReady({ kick, dive }: Plan): boolean {
    return kick !== null && dive !== null;
  }

  /** Uma roda que gira a cada rodada: cada um enfrenta gente diferente, e ninguém fica de fora. */
  private keeperOf(index: number): string {
    const { length } = this.order;
    return this.order[(index + 1 + (this.round % (length - 1))) % length]!;
  }

  private anyOf(count: number): number {
    return Math.floor(this.context.random() * count);
  }

  private start(now: number): void {
    this.plans = new Map(this.order.map((id) => [id, { kick: null, dive: null }]));
    this.results = [];
    this.phase = 'choosing';
    this.deadline = now + this.answerMs;
  }

  /** Quem não escolheu a tempo chuta e pula para qualquer lado. */
  private close(now: number): void {
    for (const plan of this.plans.values()) {
      plan.kick ??= this.anyOf(KICKS);
      plan.dive ??= this.anyOf(PENALTY.columns);
    }
    this.results = this.order.map((kickerId, index) => {
      const keeperId = this.keeperOf(index);
      const result = outcomeOf(
        this.plans.get(kickerId)!.kick!,
        this.plans.get(keeperId)!.dive!,
        this.chance(MISS),
      );
      if (result === 'goal') {
        this.award(kickerId, PRIZE, 'goal');
        this.totals.get(kickerId)!.goals++;
      } else if (result === 'saved') {
        this.award(keeperId, PRIZE, 'save');
        this.totals.get(keeperId)!.saves++;
      }
      return result;
    });
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
