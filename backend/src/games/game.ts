import type {
  ServerMessage,
  GameAction,
  GameView,
  Language,
  RuleKey,
  ScoreEntry,
} from '@muvuki/shared';
import { Tally } from './tally.ts';

export interface GameContext {
  /** Participantes, na ordem de entrada na sala. */
  readonly players: readonly string[];
  readonly language: Language;
  /** Quem caiu não trava a etapa: o jogo segue sem esperar por ele. */
  readonly isActive: (playerId: string) => boolean;
  readonly rules: Readonly<Record<RuleKey, number>>;
  readonly speedBonus: boolean;
  /** Sorteia do banco sem repetir o que a sala já viu, até o banco acabar. */
  readonly draw: <T>(bank: readonly T[], count: number) => T[];
  /** De 0 (inclusive) a 1 (exclusive). */
  readonly random: () => number;
  /** Manda algo só para as telas, sem o estado inteiro. */
  readonly toScreens: (message: ServerMessage) => void;
}

type ActionErrorCode = 'clue_reveals_word' | 'lie_is_truth' | 'answers_repeat';

/** Erro previsto de uma ação, mostrado a quem a enviou. */
export class ActionError extends Error {
  readonly code: ActionErrorCode;
  constructor(code: ActionErrorCode) {
    super(code);
    this.code = code;
  }
}

const FIRST_BONUS = 50;

/** Só letras e números, sem acento: para comparar o que as pessoas digitam. */
export const plain = (text: string) =>
  text
    .toLocaleUpperCase('pt-BR')
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '');

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

export abstract class Game {
  /** Momento da próxima troca automática de etapa. */
  deadline = 0;
  finished = false;
  /** Pontos por rodada encerrada. */
  readonly history: ScoreEntry[][] = [];
  /** O que explica os pontos no placar. */
  readonly tally = new Tally();
  protected readonly context: GameContext;
  protected readonly points: Map<string, number>;
  /** Quanto cada resposta demorou, na ordem de chegada. Medido no servidor, para ninguém forjar. */
  private readonly arrivals = new Map<string, number>();
  private openedAt = 0;
  private counted: ReadonlyMap<string, number> = new Map();

  constructor(context: GameContext) {
    this.context = context;
    this.points = new Map(context.players.map((id) => [id, 0]));
  }

  /** `silent`: nada mudou no estado que os outros veem, e a sala não o reenvia. */
  abstract act(playerId: string, action: GameAction, now: number): void | 'silent';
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

  protected get rounds(): number {
    return this.context.rules.rounds;
  }

  protected get answerMs(): number {
    return this.context.rules.seconds * 1_000;
  }

  /** Fecha a rodada depois de dar os pontos dela: é o que alimenta o placar da partida. */
  protected endRound(): void {
    this.history.push(
      this.context.players.map((playerId) => ({
        playerId,
        points: this.points.get(playerId)! - (this.counted.get(playerId) ?? 0),
      })),
    );
    this.counted = new Map(this.points);
  }

  /** Abre uma etapa de respostas e zera o registro de chegada. */
  protected openAnswers(now: number): void {
    this.arrivals.clear();
    this.openedAt = now;
  }

  /** Registra a chegada de uma resposta. Quem muda de resposta vai para o fim da fila. */
  protected register(playerId: string, now: number): void {
    this.arrivals.delete(playerId);
    this.arrivals.set(playerId, now - this.openedAt);
  }

  protected timeOf(playerId: string): number | null {
    return this.arrivals.get(playerId) ?? null;
  }

  /** Regra de todos os jogos com resposta certa: entre quem acertou, quem enviou antes ganha mais. */
  protected speedBonus(isRight: (playerId: string) => boolean): Map<string, number> {
    const count = this.context.players.length;
    if (count === 1 || !this.context.speedBonus) return new Map();
    return new Map(
      [...this.arrivals.keys()]
        .filter(isRight)
        .map((id, place) => [id, Math.round(FIRST_BONUS * (1 - place / count))]),
    );
  }

  /** Anota quem acertou, em quanto tempo e quem foi o primeiro. */
  protected noteAnswers(isRight: (playerId: string) => boolean): void {
    for (const id of this.context.players) {
      const right = isRight(id);
      this.tally.add(id, 'right', right ? 1 : 0, 1);
      if (right) this.tally.add(id, 'averageTime', this.timeOf(id)!);
    }
    this.noteFirst(isRight);
  }

  /** Só quando chegar antes vale pontos. */
  protected noteFirst(isRight: (playerId: string) => boolean): void {
    if (this.context.players.length === 1 || !this.context.speedBonus) return;
    const first = [...this.arrivals.keys()].find(isRight);
    if (first) this.tally.add(first, 'firsts', 1);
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
    return shuffle(items, this.context.random);
  }
}
