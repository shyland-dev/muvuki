import { SEQUENCE_STEP_MS, type GameAction, type SequenceView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const FIRST_LENGTH = 3;
const PADS = 4;
const REVEAL_MS = 3_500;
const PER_ROUND = 30;

/** A sequência cresce a cada rodada; errou, está fora. */
export class SequenceGame extends Game {
  private round = 0;
  private phase: SequenceView['phase'] = 'show';
  private readonly sequence: number[] = [];
  private alive: Set<string>;
  private readonly done = new Map<string, boolean>();
  private readonly counts = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.alive = new Set(context.players);
    for (let index = 0; index < FIRST_LENGTH; index++) this.grow();
    this.show(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (this.phase !== 'input' || !this.alive.has(playerId) || this.done.has(playerId)) return;
    // Só o avanço, para os outros acompanharem: as cores vêm todas juntas no fim.
    if (action.type === 'choose' && action.round === this.round + 1)
      this.counts.set(playerId, Math.min(action.option, this.sequence.length));
    if (action.type !== 'sequence') return;
    this.counts.set(playerId, this.sequence.length);
    const right =
      action.values.length === this.sequence.length &&
      action.values.every((value, index) => value === this.sequence[index]);
    this.done.set(playerId, right);
    this.register(playerId, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'input' || !this.alive.has(id) || this.done.has(id)) return null;
    const { length } = this.sequence;
    return {
      key: `${this.round}`,
      delayMs: 1_000 + length * 500,
      action: () => ({
        type: 'sequence',
        // Quanto maior a sequência, mais fácil esquecer.
        values: this.chance(1 - ((1 - skill) * length) / 8) ? [...this.sequence] : [],
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'input') return;
    const waiting = [...this.alive].filter((id) => this.context.isActive(id));
    if (waiting.length && waiting.every((id) => this.done.has(id))) this.advance(now);
  }

  override advance(now: number): void {
    switch (this.phase) {
      case 'show':
        this.phase = 'input';
        this.openAnswers(now);
        this.deadline = now + 6_000 + this.sequence.length * 1_200;
        break;
      case 'input': {
        const bonuses = this.speedBonus((id) => this.done.get(id) === true);
        for (const id of [...this.alive]) {
          if (this.done.get(id)) {
            this.awardParts(id, { right: PER_ROUND, speed: bonuses.get(id) ?? 0 });
            this.tally.add(id, 'longest', this.sequence.length);
          } else this.alive.delete(id);
        }
        this.noteFirst((id) => this.done.get(id) === true);
        this.endRound();
        this.phase = 'reveal';
        this.deadline = now + REVEAL_MS;
        break;
      }
      case 'reveal':
        if (!this.alive.size || this.round + 1 === this.rounds) this.finished = true;
        else {
          this.round++;
          this.grow();
          this.show(now);
        }
    }
  }

  override view(viewer: string | null, now: number): SequenceView {
    return {
      id: 'sequence',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      length: this.sequence.length,
      // Na hora de repetir, ninguém recebe a resposta.
      sequence: this.phase === 'input' ? null : this.sequence,
      alive: [...this.alive],
      done: [...this.done.keys()],
      counts: this.context.players.map((id) => this.counts.get(id) ?? 0),
    };
  }

  private grow(): void {
    this.sequence.push(Math.floor(this.context.random() * PADS));
  }

  private show(now: number): void {
    this.phase = 'show';
    this.done.clear();
    this.counts.clear();
    this.deadline = now + 1_000 + this.sequence.length * SEQUENCE_STEP_MS;
  }
}
