import {
  INKS,
  type DefuseRow,
  type DefuseStep,
  type DefuseView,
  type GameAction,
} from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';

const REVEAL_MS = 7_000;
/** Etapas da primeira bomba. Cada bomba seguinte tem uma a mais. */
const STEPS = 4;
const SYMBOLS = 8;
const COLORS = INKS.pt.length;
const WIRES = 4;
const DIGITS = 6;
/** Tentar todas as opções tem de custar mais que perguntar aos outros. */
const PENALTY_MS = 10_000;
const PER_STEP = 15;
const PER_DEFUSED = 100;

/** Uma etapa e as linhas do manual que a resolvem. */
interface Plan {
  readonly step: DefuseStep;
  readonly rows: readonly DefuseRow[];
  readonly answer: number;
}

/** O painel mostra a bomba, e o manual está repartido entre os aparelhos: só conversando se desarma. */
export class DefuseGame extends Game {
  private round = 0;
  private phase: DefuseView['phase'] = 'playing';
  /** Quem tem cada linha do manual. */
  private manual = new Map<DefuseRow, string>();
  private solved = 0;
  /** Cresce a cada etapa: uma jogada atrasada não vale na seguinte. */
  private step = 0;
  private plan!: Plan;
  private operatorId = '';
  private mistakes = 0;
  /** Os erros desta etapa. Repetir um deles é toque duplo, e não custa de novo. */
  private readonly wrong = new Set<number>();
  private won: boolean | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.arm(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing') return;
    if (playerId !== this.operatorId || action.round !== this.step) return;
    if (this.wrong.has(action.option)) return;
    const isRight = action.option === this.plan.answer;
    this.tally.add(playerId, 'right', isRight ? 1 : 0, 1);
    if (!isRight) {
      this.wrong.add(action.option);
      this.mistakes++;
      this.deadline -= PENALTY_MS;
      if (this.deadline <= now) this.end(false, now);
      return;
    }
    this.solved++;
    for (const id of this.context.players) this.award(id, PER_STEP, 'mission');
    if (this.solved === this.steps) this.end(true, now);
    else this.next();
  }

  /** Se caiu alguém que a etapa precisa, vem outra. */
  override settle(): void {
    if (this.phase !== 'playing') return;
    const needed = [this.operatorId, ...this.plan.rows.map((row) => this.manual.get(row)!)];
    if (needed.every((id) => this.context.isActive(id))) return;
    if (this.context.players.some((id) => this.context.isActive(id))) this.next();
  }

  override advance(now: number): void {
    if (this.phase === 'playing') this.end(false, now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.arm(now);
    }
  }

  override view(viewer: string | null, now: number): DefuseView {
    return {
      id: 'defuse',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      solved: this.solved,
      steps: this.steps,
      mistakes: this.mistakes,
      operatorId: this.operatorId,
      current: this.plan.step,
      // Cada um só recebe as próprias linhas, e o painel, nenhuma.
      manual: [...this.manual].filter(([, id]) => id === viewer).map(([row]) => row),
      won: this.won,
    };
  }

  private get steps(): number {
    return STEPS + this.round;
  }

  private arm(now: number): void {
    const { random } = this.context;
    const roll = (size: number) => Math.floor(random() * size);
    const digits = this.shuffle(Array.from({ length: DIGITS }, (_, index) => index));
    const rows: DefuseRow[] = [
      ...Array.from({ length: SYMBOLS }, (_, key): DefuseRow => ({
        page: 'symbols',
        key,
        value: roll(COLORS),
      })),
      ...Array.from({ length: COLORS }, (_, key): DefuseRow => ({
        page: 'codes',
        key,
        value: digits[key]!,
      })),
      ...Array.from({ length: COLORS }, (_, key): DefuseRow => ({
        page: 'wires',
        key,
        value: roll(WIRES),
      })),
    ];
    // Cada página é repartida à parte, para todos terem um pouco de tudo.
    const players = this.shuffle(this.context.players);
    let turn = 0;
    this.manual = new Map(
      (['symbols', 'codes', 'wires'] as const).flatMap((page) =>
        this.shuffle(rows.filter((row) => row.page === page))
          .map((row): [DefuseRow, string] => [row, players[turn++ % players.length]!])
          // Na ordem da página, para achar rápido.
          .sort(([a], [b]) => a.key - b.key),
      ),
    );
    this.phase = 'playing';
    this.solved = 0;
    this.mistakes = 0;
    this.won = null;
    this.deadline = now + this.answerMs;
    this.next();
  }

  /** Sorteia uma etapa cujo manual está com outra pessoa: quem opera nunca sabe a resposta. */
  private next(): void {
    this.step++;
    this.wrong.clear();
    const active = this.context.players.filter((id) => this.context.isActive(id));
    const plans = this.shuffle(this.plans());
    const holders = ({ rows }: Plan) => rows.map((row) => this.manual.get(row)!);
    const operators = (plan: Plan) => active.filter((id) => !holders(plan).includes(id));
    // Muda sempre de etapa e, se der, de operador.
    const isNew = (plan: Plan) => JSON.stringify(plan.step) !== JSON.stringify(this.plan?.step);
    const possible = plans.filter(
      (plan) =>
        isNew(plan) && operators(plan).length && holders(plan).every((id) => active.includes(id)),
    );
    const kinds = this.shuffle(['color', 'code', 'wires'] as const);
    this.plan =
      kinds
        .map((kind) => possible.find((plan) => plan.step.kind === kind))
        .find((plan) => plan !== undefined) ?? plans[0]!;
    const able = this.shuffle(operators(this.plan));
    this.operatorId =
      able.find((id) => id !== this.operatorId) ?? able[0] ?? this.context.players[0]!;
  }

  private plans(): Plan[] {
    const rows = [...this.manual.keys()];
    const code = (ink: number) => rows.find((row) => row.page === 'codes' && row.key === ink)!;
    return rows.flatMap((row): Plan[] => {
      if (row.page === 'symbols') {
        const { key: symbol, value: ink } = row;
        return [
          { step: { kind: 'color', symbol }, rows: [row], answer: ink },
          { step: { kind: 'code', symbol }, rows: [row, code(ink)], answer: code(ink).value },
        ];
      }
      if (row.page !== 'wires') return [];
      const others = Array.from({ length: WIRES - 1 }, () =>
        Math.floor(this.context.random() * COLORS),
      );
      return [
        { step: { kind: 'wires', wires: [row.key, ...others] }, rows: [row], answer: row.value },
      ];
    });
  }

  private end(won: boolean, now: number): void {
    this.won = won;
    for (const id of this.context.players) {
      if (won) this.award(id, PER_DEFUSED, 'win');
      this.tally.add(id, 'defused', won ? 1 : 0, 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
