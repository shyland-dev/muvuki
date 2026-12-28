import { CONQUEST, type ConquestView, type GameAction, type Team } from '@muvuki/shared';
import type { ChoiceRound } from './choice.ts';
import { challengeOf, quickRound } from './choice-games.ts';
import { Game, splitTeams, type GameContext, type RobotMove, type Sides } from './game.ts';

const REVEAL_MS = 7_000;
const LOCK_MS = 2_000;
const PER_CELL = 10;
const PER_ROUND = 100;
const { columns, rows, starValue } = CONQUEST;
const SIZE = columns * rows;

interface Soldier {
  step: number;
  /** Nulo depois do acerto, até escolher a casa. */
  question: ChoiceRound | null;
  lockedUntil: number;
}

const touching = (a: number, b: number) =>
  Math.abs((a % columns) - (b % columns)) +
    Math.abs(Math.floor(a / columns) - Math.floor(b / columns)) ===
  1;

/** Dois times disputam o mapa: cada acerto vale uma casa vizinha, livre ou do adversário. */
export class ConquestGame extends Game {
  private readonly sides: Sides;
  private round = 0;
  private phase: ConquestView['phase'] = 'playing';
  private cells: (Team | null)[] = [];
  private stars: number[] = [];
  private winner: Team | null = null;
  private soldiers = new Map<string, Soldier>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.sides = splitTeams(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const soldier = this.soldiers.get(playerId)!;
    if (action.type !== 'choose' || this.phase !== 'playing') return;
    if (action.round !== soldier.step || now < soldier.lockedUntil) return;
    if (soldier.question) {
      const isRight = soldier.question.correct!.includes(action.option);
      this.tally.add(playerId, 'right', isRight ? 1 : 0, 1);
      soldier.step++;
      soldier.question = isRight ? null : quickRound(this.context, this.round);
      if (!isRight) soldier.lockedUntil = now + LOCK_MS;
      return;
    }
    const team = this.teamOf(playerId);
    if (!this.targets(team).includes(action.option)) return;
    this.cells[action.option] = team;
    this.award(playerId, PER_CELL, 'cells');
    this.tally.add(playerId, 'conquered', 1);
    soldier.step++;
    soldier.question = quickRound(this.context, this.round);
    // Sem território, o outro time não teria de onde voltar.
    if (!this.cells.includes(team ? 0 : 1)) this.advance(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing') return null;
    const { step, question } = this.soldiers.get(id)!;
    return {
      key: `${this.round}-${step}`,
      delayMs: question ? this.think(skill, 2_200, 4_500) : 900,
      action: () => ({
        type: 'choose',
        round: step,
        option: question
          ? this.pick(question.options.length, question.correct!, skill)
          : this.shuffle(this.targets(this.teamOf(id)))[0]!,
      }),
    };
  }

  /** Ninguém espera ninguém: a rodada acaba no tempo ou com o mapa tomado. */
  override settle(): void {}

  override advance(now: number): void {
    if (this.phase === 'playing') {
      const [first, second] = this.totals();
      this.winner = first === second ? null : first > second ? 0 : 1;
      if (this.winner !== null)
        for (const id of this.sides[this.winner]) this.award(id, PER_ROUND, 'win');
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): ConquestView {
    const soldier =
      this.isPlaying(viewer) && this.phase === 'playing' ? this.soldiers.get(viewer)! : null;
    return {
      id: 'conquest',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      sides: this.sides,
      cells: this.cells,
      stars: this.stars,
      totals: this.totals(),
      winner: this.winner,
      step: soldier?.step ?? 0,
      challenge: soldier?.question ? challengeOf(soldier.question) : null,
      targets: soldier && !soldier.question ? this.targets(this.teamOf(viewer!)) : [],
      lockedMs: soldier ? Math.max(0, soldier.lockedUntil - now) : 0,
    };
  }

  private teamOf(playerId: string): Team {
    return this.sides[1].includes(playerId) ? 1 : 0;
  }

  /** Casas que não são do time e encostam nas dele. */
  private targets(team: Team): number[] {
    return [...this.cells.keys()].filter(
      (cell) =>
        this.cells[cell] !== team &&
        this.cells.some((owner, other) => owner === team && touching(cell, other)),
    );
  }

  private totals(): [number, number] {
    const count = (team: Team) =>
      this.cells.reduce<number>(
        (total, owner, cell) =>
          total + (owner === team ? (this.stars.includes(cell) ? starValue : 1) : 0),
        0,
      );
    return [count(0), count(1)];
  }

  /** Cada time começa com a coluna da sua ponta. As estrelas ficam espelhadas, para ser justo. */
  private start(now: number): void {
    this.cells = Array.from({ length: SIZE }, (_, cell) =>
      cell % columns === 0 ? 0 : cell % columns === columns - 1 ? 1 : null,
    );
    const half = [...this.cells.keys()].filter((cell) => {
      const column = cell % columns;
      return column > 1 && column < (columns - 1) / 2;
    });
    this.stars = this.shuffle(half)
      .slice(0, 2)
      .flatMap((cell) => [cell, SIZE - 1 - cell]);
    this.winner = null;
    this.soldiers = new Map(
      this.context.players.map((id) => [
        id,
        { step: 1, question: quickRound(this.context, this.round), lockedUntil: 0 },
      ]),
    );
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
  }
}
