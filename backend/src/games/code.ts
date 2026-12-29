import type { CodeTry, CodeView, GameAction } from '@muvuki/shared';
import type { RobotMove } from './game.ts';
import { PuzzleGame } from './puzzle.ts';

const SLOTS = 4;
const SYMBOLS = 6;
const TRIES = 8;

/** Certos no lugar certo e certos fora do lugar. */
export function markCode(secret: readonly number[], values: readonly number[]): CodeTry {
  const exact = values.filter((value, slot) => value === secret[slot]).length;
  let common = 0;
  for (let symbol = 0; symbol < SYMBOLS; symbol++) {
    const times = (list: readonly number[]) => list.filter((value) => value === symbol).length;
    common += Math.min(times(secret), times(values));
  }
  return { values, exact, near: common - exact };
}

/** Todas as senhas que ainda combinam com as tentativas. */
export function codesLeft(tries: readonly CodeTry[]): number[][] {
  const all = Array.from({ length: SYMBOLS ** SLOTS }, (_, index) =>
    Array.from({ length: SLOTS }, (_, slot) => Math.floor(index / SYMBOLS ** slot) % SYMBOLS),
  );
  return all.filter((code) =>
    tries.every(({ values, exact, near }) => {
      const mark = markCode(code, values);
      return mark.exact === exact && mark.near === near;
    }),
  );
}

/** Descubra a senha de quatro símbolos. Cada tentativa conta quantos acertou, mas não quais. */
export class CodeGame extends PuzzleGame<{ readonly solution: readonly number[] }> {
  /** Criado antes do construtor de cima, que abre a primeira rodada. */
  declare private tries: Map<string, readonly CodeTry[]>;

  protected override create(): { readonly solution: readonly number[] } {
    this.tries = new Map();
    const { random } = this.context;
    return { solution: Array.from({ length: SLOTS }, () => Math.floor(random() * SYMBOLS)) };
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'cells' || !this.accepts(playerId, action)) return;
    // Repetir a última não ensina nada: é um toque duplo.
    const last = this.triesOf(playerId).at(-1);
    if (last?.values.every((value, index) => value === action.values[index])) return;
    const tries = [...this.triesOf(playerId), markCode(this.puzzle.solution, action.values)];
    this.tries.set(playerId, tries);
    super.act(playerId, action, now);
    // Sem mais tentativas: a rodada não espera por esta pessoa.
    if (tries.length === TRIES) this.done.add(playerId);
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const tries = this.triesOf(id);
    if (!this.isOpen(id)) return null;
    return {
      key: `${this.round}-${tries.length}`,
      delayMs: this.think(skill, 7_000, 12_000),
      action: () => {
        // Um robô distraído esquece as tentativas mais antigas.
        const left = codesLeft(this.chance(skill) ? tries : tries.slice(-2));
        const values = left[Math.floor(this.context.random() * left.length)]!;
        return { type: 'cells', round: this.round + 1, values };
      },
    };
  }

  protected override fits(values: readonly number[]): boolean {
    return values.length === SLOTS && values.every((value) => value < SYMBOLS);
  }

  protected override isSolved(values: readonly number[]): boolean {
    return values.every((value, slot) => value === this.puzzle.solution[slot]);
  }

  protected override count(_values: readonly number[], playerId: string): number {
    return this.triesOf(playerId).length;
  }

  protected override filled(_values: readonly number[], playerId: string): readonly number[] {
    return this.triesOf(playerId).flatMap(({ exact, near }) =>
      Array.from({ length: SLOTS }, (_, slot) => (slot < exact ? 1 : slot < exact + near ? 2 : 0)),
    );
  }

  protected override unfinished(): readonly number[] {
    return [];
  }

  override view(viewer: string | null, now: number): CodeView {
    return {
      ...this.base(viewer, now),
      id: 'code',
      size: SLOTS,
      total: TRIES,
      symbols: SYMBOLS,
      yourTries: this.triesOf(viewer ?? ''),
    };
  }

  private triesOf(playerId: string): readonly CodeTry[] {
    return this.tries.get(playerId) ?? [];
  }
}
