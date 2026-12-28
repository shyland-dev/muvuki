import { mixCups, type CupsView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const SHOW_MS = 2_200;
const REVEAL_MS = 5_000;
const RIGHT = 100;
/** Copos em cada rodada. As seguintes repetem o último. */
const CUPS = [3, 3, 4, 4, 5] as const;

/** A bolinha entra em um copo, os copos trocam de lugar, e todos dizem onde ela parou. */
export class CupsGame extends Game {
  private round = 0;
  private phase: CupsView['phase'] = 'showing';
  private cups = 3;
  private start = 0;
  private swaps: (readonly [number, number])[] = [];
  private stepMs = 0;
  private readonly choices = new Map<string, number>();
  private readonly earned = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.build(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.round + 1) return;
    if (this.phase !== 'choosing' || action.option >= this.cups) return;
    if (this.choices.get(playerId) === action.option) return;
    this.choices.set(playerId, action.option);
    this.register(playerId, now);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'choosing' || this.choices.has(id)) return null;
    return {
      key: `${this.round}`,
      delayMs: this.think(skill, 600, 2_500),
      action: () => ({
        type: 'choose',
        round: this.round + 1,
        option: this.pick(this.cups, [this.ball], skill),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'choosing' && this.everyoneIn(this.choices)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'showing') {
      this.phase = 'mixing';
      this.deadline = now + this.swaps.length * this.stepMs;
    } else if (this.phase === 'mixing') {
      this.phase = 'choosing';
      this.openAnswers(now);
      this.deadline = now + this.answerMs;
    } else if (this.phase === 'choosing') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.build(now);
    }
  }

  override view(viewer: string | null, now: number): CupsView {
    const isOver = this.phase === 'reveal';
    return {
      id: 'cups',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      cups: this.cups,
      start: this.start,
      swaps: this.swaps,
      stepMs: this.stepMs,
      answered: [...this.choices.keys()],
      yourChoice: this.choices.get(viewer ?? '') ?? null,
      ball: isOver ? this.ball : null,
      picks: isOver
        ? [...this.choices].map(([playerId, option]) => ({
            playerId,
            option,
            points: this.earned.get(playerId) ?? 0,
          }))
        : null,
    };
  }

  /** Onde a bolinha parou. */
  private get ball(): number {
    return mixCups(this.cups, this.swaps).indexOf(this.start);
  }

  private build(now: number): void {
    const { random } = this.context;
    this.cups = CUPS[Math.min(this.round, CUPS.length - 1)]!;
    this.start = Math.floor(random() * this.cups);
    this.swaps = [];
    const count = Math.min(16, 5 + this.round * 2);
    while (this.swaps.length < count) {
      const [first, second] = this.shuffle([...Array(this.cups).keys()]) as [number, number];
      const last = this.swaps.at(-1);
      // Repetir a troca só desfaz a anterior.
      if (last?.includes(first) && last.includes(second)) continue;
      this.swaps.push([first, second]);
    }
    this.stepMs = Math.max(280, 620 - this.round * 60);
    this.choices.clear();
    this.earned.clear();
    this.phase = 'showing';
    this.deadline = now + SHOW_MS;
  }

  private close(now: number): void {
    const { ball } = this;
    const isRight = (id: string) => this.choices.get(id) === ball;
    const bonuses = this.speedBonus(isRight);
    this.noteAnswers(isRight);
    for (const id of this.choices.keys())
      if (isRight(id))
        this.earned.set(id, this.awardParts(id, { right: RIGHT, speed: bonuses.get(id) ?? 0 }));
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
