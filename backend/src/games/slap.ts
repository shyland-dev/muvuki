import type { GameAction, SlapView, SuitCard } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const RANKS = 13;
const ACE = 14;
/** O ás conta um e, nas cartas, vale 14. */
const rankOf = (count: number) => (count === 1 ? ACE : count);
const FIRST_PACE_MS = 1_500;
const LAST_PACE_MS = 850;
const PACE_STEP_MS = 60;
const SHOW_MS = 2_800;
const REVEAL_MS = 5_000;
/** Cartas até a que bate, contando com ela. */
const GAP = { min: 3, spread: 7 } as const;
/** Por ordem de reação. */
const PLACES = [30, 20, 10];
const FOUL = 10;
/** Mais rápido que isso não é reação humana. */
const FASTEST_HUMAN_MS = 80;

/** A contagem anda de ás a rei, uma carta por vez. Quando as duas batem, vale o tapa mais rápido. */
export class SlapGame extends Game {
  private matches = 0;
  private step = 0;
  private count = 0;
  private card!: SuitCard;
  /** Quantas cartas faltam para uma que bate. */
  private left = 0;
  private pile = 0;
  private phase: SlapView['phase'] = 'playing';
  /** O tempo de quem bateu nesta carta. */
  private readonly slaps = new Map<string, number>();
  private result: SlapView['result'] = null;
  /** Um número por pessoa e carta, para os robôs não mudarem de ideia. */
  private readonly moods = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.left = this.gap();
    this.turnCard(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'tap' || action.round !== this.step || this.phase !== 'playing') return;
    if (this.slaps.has(playerId) || action.reactionMs === null) return;
    const reactionMs = Math.max(FASTEST_HUMAN_MS, Math.round(action.reactionMs));
    this.slaps.set(playerId, reactionMs);
    if (this.isMatch) this.settle(now);
    else if (this.points.get(playerId)! >= FOUL) this.award(playerId, -FOUL, 'wrong');
    if (!this.isMatch) this.tally.add(playerId, 'falseStarts', 1);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.slaps.has(id)) return null;
    const mood = this.moods.get(id) ?? 1;
    if (!this.isMatch && mood > (1 - skill) * 0.06) return null;
    const reactionMs = Math.round(320 + mood * 500 * (1.3 - skill));
    return {
      key: `${this.step}`,
      delayMs: reactionMs,
      action: () => ({ type: 'tap', round: this.step, reactionMs }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'playing' && this.isMatch && this.everyoneIn(this.slaps)) this.show(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      if (this.isMatch) this.show(now);
      else this.turnCard(now);
    } else if (this.phase === 'reveal') this.finished = true;
    else if (this.matches === this.rounds) {
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else {
      this.count = 0;
      this.pile = 0;
      this.left = this.gap();
      this.phase = 'playing';
      this.turnCard(now);
    }
  }

  override view(viewer: string | null, now: number): SlapView {
    return {
      id: 'slap',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.phase === 'playing' ? null : this.remaining(now),
      round: Math.min(this.matches + 1, this.rounds),
      rounds: this.rounds,
      step: this.step,
      count: rankOf(this.count),
      card: this.card,
      pile: this.pile,
      slapped: [...this.slaps.keys()],
      result: this.result,
      totals: this.scores(),
    };
  }

  private get isMatch(): boolean {
    return this.card.rank === rankOf(this.count);
  }

  private gap(): number {
    return GAP.min + Math.floor(this.context.random() * GAP.spread);
  }

  private turnCard(now: number): void {
    const { random } = this.context;
    this.step++;
    this.pile++;
    this.count = (this.count % RANKS) + 1;
    this.left--;
    // Qualquer valor, menos o da contagem.
    const other = ((this.count + Math.floor(random() * (RANKS - 1))) % RANKS) + 1;
    this.card = { rank: rankOf(this.left ? other : this.count), suit: Math.floor(random() * 4) };
    this.slaps.clear();
    this.result = null;
    for (const id of this.context.players) this.moods.set(id, random());
    const pace = Math.max(LAST_PACE_MS, FIRST_PACE_MS - this.matches * PACE_STEP_MS);
    this.deadline = now + pace;
  }

  private show(now: number): void {
    const times = [...this.slaps].sort(([, a], [, b]) => a - b);
    this.result = times.map(([playerId, reactionMs]) => {
      // Empatados dividem a posição.
      const points = PLACES[times.findIndex(([, time]) => time === reactionMs)] ?? 0;
      this.award(playerId, points, 'speed');
      this.tally.add(playerId, 'reaction', reactionMs);
      return { playerId, reactionMs, points };
    });
    if (times[0]) this.tally.add(times[0][0], 'firsts', 1);
    this.matches++;
    this.endRound();
    this.phase = 'showing';
    this.deadline = now + SHOW_MS;
  }
}
