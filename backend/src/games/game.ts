import type { GameAction, GameView, ScoreEntry } from '@muvuki/shared';

export interface GameContext {
  /** Participantes, na ordem de entrada na sala. */
  readonly players: readonly string[];
  /** Quem caiu não trava a etapa: o jogo segue sem esperar por ele. */
  readonly isActive: (playerId: string) => boolean;
  /** De 0 (inclusive) a 1 (exclusive). */
  readonly random: () => number;
}

/** Erro previsto de uma ação, mostrado a quem a enviou. */
export class ActionError extends Error {
  readonly code: 'clue_reveals_word';
  constructor(code: 'clue_reveals_word') {
    super(code);
    this.code = code;
  }
}

export abstract class Game {
  /** Momento da próxima troca automática de etapa. */
  deadline = 0;
  finished = false;
  protected readonly context: GameContext;
  protected readonly points: Map<string, number>;

  constructor(context: GameContext) {
    this.context = context;
    this.points = new Map(context.players.map((id) => [id, 0]));
  }

  abstract act(playerId: string, action: GameAction, now: number): void;
  /** Chamado quando o prazo da etapa vence. */
  abstract advance(now: number): void;
  /** Encerra a etapa antes do prazo se ninguém mais falta. Chamado também quando alguém cai. */
  abstract settle(now: number): void;
  /** Visão de um jogador ou, com `viewer` nulo, da TV. Segredos só podem sair para o próprio dono. */
  abstract view(viewer: string | null, now: number): GameView;

  scores(): ScoreEntry[] {
    return [...this.points]
      .map(([playerId, points]) => ({ playerId, points }))
      .sort((a, b) => b.points - a.points);
  }

  protected award(playerId: string, points: number): void {
    this.points.set(playerId, (this.points.get(playerId) ?? 0) + points);
  }

  protected isPlaying(viewer: string | null): viewer is string {
    return viewer !== null && this.points.has(viewer);
  }

  protected everyoneIn(done: { has(id: string): boolean }): boolean {
    const active = this.context.players.filter((id) => this.context.isActive(id));
    // Com todos fora (ex.: solo com a tela bloqueada), espera o prazo em vez de pular a etapa.
    return active.length > 0 && active.every((id) => done.has(id));
  }

  protected remaining(now: number): number {
    return Math.max(0, this.deadline - now);
  }

  protected shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const other = Math.floor(this.context.random() * (index + 1));
      [result[index], result[other]] = [result[other]!, result[index]!];
    }
    return result;
  }
}
