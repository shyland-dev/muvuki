import type { GameAction, UniquePick, UniqueView } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 7_000;
const PER_NUMBER = 10;
const TOP_BONUS = 50;

/** Todos escolhem um número em segredo, e só vale o que ninguém repetiu. */
export class UniqueGame extends Game {
  private round = 0;
  private phase: UniqueView['phase'] = 'choosing';
  private readonly choices = new Map<string, number>();
  private picks: UniquePick[] | null = null;
  /** Dois a mais que o número de jogadores: sempre dá para fugir dos outros. */
  private readonly max: number;

  constructor(context: GameContext, now: number) {
    super(context);
    this.max = context.players.length + 2;
    this.deadline = now + this.answerMs;
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'choosing') return;
    if (action.round !== this.round + 1 || action.option < 1 || action.option > this.max) return;
    if (this.choices.has(playerId)) return;
    this.choices.set(playerId, action.option);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'choosing' || this.choices.has(id)) return null;
    return {
      key: `${this.round}`,
      delayMs: this.think(skill, 1_000, 3_500),
      action: () => ({
        type: 'choose',
        round: this.round + 1,
        option: 1 + Math.floor(this.context.random() * this.max),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'choosing' && this.everyoneIn(this.choices)) this.reveal(now);
  }

  override advance(now: number): void {
    if (this.phase === 'choosing') this.reveal(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.choices.clear();
      this.picks = null;
      this.phase = 'choosing';
      this.deadline = now + this.answerMs;
    }
  }

  override view(viewer: string | null, now: number): UniqueView {
    return {
      id: 'unique',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      max: this.max,
      answered: [...this.choices.keys()],
      yourPick: (viewer === null ? null : this.choices.get(viewer)) ?? null,
      picks: this.picks,
    };
  }

  private reveal(now: number): void {
    let hasTop = false;
    this.picks = [];
    for (let number = this.max; number > 0; number--) {
      const players = [...this.choices].filter(([, pick]) => pick === number).map(([id]) => id);
      if (!players.length) continue;
      const [alone, ...others] = players;
      const isAlone = !others.length;
      const bonus = isAlone && !hasTop ? TOP_BONUS : 0;
      const points = isAlone
        ? this.awardParts(alone!, { right: number * PER_NUMBER, ...(bonus && { bonus }) })
        : 0;
      hasTop ||= isAlone;
      this.picks.push({ number, players, points });
      for (const id of players) this.tally.add(id, 'right', isAlone ? 1 : 0, 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
