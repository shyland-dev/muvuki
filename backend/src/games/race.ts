import {
  RACE,
  type BoardFrame,
  type GameAction,
  type RaceCell,
  type RaceView,
} from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 7_000;
const MOVE_MS = 5_500;
const LAST = RACE.cells - 1;
const MAX_TURNS = 25;
const PER_FINISH = 100;
const PER_CELL = 3;
const PER_STAR = 15;
/** Casas especiais por corrida. Nunca na largada nem na chegada. */
const SPECIALS: readonly RaceCell[] = [
  ...Array<RaceCell>(4).fill('boost'),
  ...Array<RaceCell>(4).fill('trap'),
  ...Array<RaceCell>(4).fill('star'),
  ...Array<RaceCell>(2).fill('swap'),
];

/** Quanto cada um anda: o número escolhido, menos um para cada outra pessoa que o repetiu. */
export function raceMoves(picks: ReadonlyMap<string, number>): Map<string, number> {
  const counts = new Map<number, number>();
  for (const value of picks.values()) counts.set(value, (counts.get(value) ?? 0) + 1);
  return new Map(
    [...picks].map(([id, value]) => [id, Math.max(0, value - counts.get(value)! + 1)]),
  );
}

export class RaceGame extends Game {
  private round = 0;
  private step = 0;
  private turns = 0;
  private phase: RaceView['phase'] = 'choosing';
  private track: RaceCell[] = [];
  private cells = new Map<string, number>();
  private frames: BoardFrame[] = [];
  private readonly picks = new Map<string, number>();
  private moves = new Map<string, number>();
  private winners: string[] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'choosing' || action.round !== this.step) return;
    if (action.option < 1 || action.option > RACE.highest || this.picks.has(playerId)) return;
    this.picks.set(playerId, action.option);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'choosing' || this.picks.has(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_000, 3_000),
      action: () => ({
        type: 'choose',
        round: this.step,
        option: 1 + Math.floor(this.context.random() * RACE.highest),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'choosing' && this.everyoneIn(this.picks)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.move(now);
    else if (this.phase === 'moving') {
      if (this.turns === MAX_TURNS || [...this.cells.values()].includes(LAST)) this.close(now);
      else this.open(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): RaceView {
    return {
      id: 'race',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      track: this.track,
      frames: this.frames,
      chosen: [...this.picks.keys()],
      picks:
        this.phase === 'choosing'
          ? []
          : [...this.picks].map(([playerId, value]) => ({
              playerId,
              value,
              moved: this.moves.get(playerId)!,
            })),
      yourPick: this.picks.get(viewer ?? '') ?? null,
      winners: this.winners,
    };
  }

  private frame(): BoardFrame {
    return [...this.cells].map(([playerId, cell]) => ({ playerId, cell }));
  }

  private move(now: number): void {
    this.turns++;
    this.moves = raceMoves(this.picks);
    this.frames = [this.frame()];
    for (const [id, moved] of this.moves) {
      this.cells.set(id, Math.min(LAST, this.cells.get(id)! + moved));
      this.tally.add(id, 'steps', moved);
    }
    this.frames.push(this.frame());
    // As casas valem para quem andou, do primeiro ao último, e uma não puxa a outra.
    const order = [...this.moves].filter(([, moved]) => moved > 0).map(([id]) => id);
    order.sort((a, b) => this.cells.get(b)! - this.cells.get(a)!);
    const landed = new Map(order.map((id) => [id, this.track[this.cells.get(id)!]]));
    for (const id of order) this.land(id, landed.get(id)!);
    this.frames.push(this.frame());
    this.phase = 'moving';
    this.deadline = now + MOVE_MS;
  }

  private land(id: string, kind: RaceCell): void {
    const cell = this.cells.get(id)!;
    if (kind === 'boost') this.cells.set(id, Math.min(LAST, cell + 2));
    if (kind === 'trap') this.cells.set(id, Math.max(0, cell - 2));
    if (kind === 'star') this.award(id, PER_STAR, 'bonus');
    if (kind !== 'swap') return;
    // Troca com quem está logo à frente, menos com quem já chegou.
    const [ahead] = [...this.cells]
      .filter(([, other]) => other > cell && other < LAST)
      .sort((a, b) => a[1] - b[1]);
    if (!ahead) return;
    this.cells.set(id, ahead[1]);
    this.cells.set(ahead[0], cell);
  }

  private open(now: number): void {
    this.step++;
    this.picks.clear();
    this.frames = [this.frame()];
    this.phase = 'choosing';
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    const best = Math.max(...this.cells.values());
    for (const [id, cell] of this.cells) {
      if (cell === best) this.winners.push(id);
      if (cell === best) this.award(id, PER_FINISH, 'win');
      else this.award(id, cell * PER_CELL, 'cells');
    }
    this.endRound();
    this.frames = [this.frame()];
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    const middle = Array.from({ length: LAST - 1 }, (_, index) => SPECIALS[index] ?? null);
    this.track = [null, ...this.shuffle(middle), null];
    this.cells = new Map(this.context.players.map((id) => [id, 0]));
    this.turns = 0;
    this.winners = [];
    this.open(now);
  }
}
