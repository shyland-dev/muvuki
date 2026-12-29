import type {
  ServerMessage,
  GameAction,
  GameView,
  HouseQuestion,
  Language,
  RuleKey,
  ScoreEntry,
  Team,
  PlayerPoints,
  PointReason,
} from '@muvuki/shared';
import { Tally } from './tally.ts';

export interface GameContext {
  /** Participantes, na ordem de entrada na sala. */
  readonly players: readonly string[];
  readonly language: Language;
  /** Quem caiu não trava a etapa: o jogo segue sem esperar por ele. */
  readonly isActive: (playerId: string) => boolean;
  /** Quem saiu da sala ou da partida, e não só caiu: o tempo dele não corre inteiro. */
  readonly hasLeft: (playerId: string) => boolean;
  readonly rules: Readonly<Record<RuleKey, number>>;
  readonly speedBonus: boolean;
  /** Sorteia do banco sem repetir o que a sala já viu, até o banco acabar. */
  readonly draw: <T>(bank: readonly T[], count: number) => T[];
  readonly house: readonly HouseQuestion[];
  /** Time escolhido no salão. Nulo com os times desligados. */
  readonly teamOf: (playerId: string) => Team | null;
  /** De 0 (inclusive) a 1 (exclusive). */
  readonly random: () => number;
  /** Falso nas salas sem painel: o que o painel mostraria vai para os jogadores. */
  readonly hasScreen: () => boolean;
  /** Manda algo só para quem mostra o jogo (as telas ou, sem elas, os aparelhos), sem o estado inteiro. */
  readonly toViewers: (message: ServerMessage, exceptId?: string) => void;
}

type ActionErrorCode = 'clue_reveals_word' | 'lie_is_truth' | 'answers_repeat' | 'unknown_word';

/** Erro previsto de uma ação, mostrado a quem a enviou. */
export class ActionError extends Error {
  readonly code: ActionErrorCode;
  constructor(code: ActionErrorCode) {
    super(code);
    this.code = code;
  }
}

const FIRST_BONUS = 50;
/** O tempo da vez de quem saiu: dá para ver a jogada automática acontecer. */
const AWAY_MS = 1_000;

/** Só letras e números, sem acento: para comparar o que as pessoas digitam. */
export const plain = (text: string) =>
  text
    .toLocaleUpperCase('pt-BR')
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '');

/** Quantas letras é preciso pôr, tirar ou trocar para uma palavra virar a outra. */
function distance(first: string, second: string): number {
  let row = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let i = 1; i <= first.length; i++) {
    const next = [i];
    for (let j = 1; j <= second.length; j++)
      next.push(
        Math.min(
          row[j]! + 1,
          next[j - 1]! + 1,
          row[j - 1]! + (first[i - 1] === second[j - 1] ? 0 : 1),
        ),
      );
    row = next;
  }
  return row[second.length]!;
}

/** "Quase!": uma letra errada, ou duas nas palavras longas. Recebe textos já passados por `plain`. */
export const isClose = (guess: string, word: string) =>
  word.length >= 4 && distance(guess, word) <= (word.length >= 8 ? 2 : 1);

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

export type Sides = readonly [readonly string[], readonly string[]];

/** Os times do salão ou, sem eles ou com todos no mesmo, uma divisão sorteada. */
export function splitTeams({ players, teamOf, random }: GameContext): Sides {
  const [first, second] = ([0, 1] as const).map((team) =>
    players.filter((id) => teamOf(id) === team),
  ) as [string[], string[]];
  if (first.length && second.length) return [first, second];
  const mixed = shuffle(players, random);
  return [mixed.filter((_, index) => index % 2 === 0), mixed.filter((_, index) => index % 2 === 1)];
}

/** A próxima jogada de um robô. Enquanto `key` não muda, a sala espera `delayMs` uma vez só. */
export interface RobotMove {
  readonly key: string;
  readonly delayMs: number;
  readonly action: () => GameAction;
}

export abstract class Game {
  /** Momento da próxima troca automática de etapa. */
  deadline = 0;
  finished = false;
  /** Pontos por rodada encerrada. */
  readonly history: ScoreEntry[][] = [];
  /** De onde vieram os pontos das rodadas encerradas. */
  explained: readonly PlayerPoints[] = [];
  /** O que explica os pontos no placar. */
  readonly tally = new Tally();
  protected readonly context: GameContext;
  protected readonly points: Map<string, number>;
  private readonly parts: ReadonlyMap<string, Map<PointReason, number>>;
  /** Quanto cada resposta demorou, na ordem de chegada. Medido no servidor, para ninguém forjar. */
  private readonly arrivals = new Map<string, number>();
  private openedAt = 0;
  private counted: ReadonlyMap<string, number> = new Map();

  constructor(context: GameContext) {
    this.context = context;
    this.points = new Map(context.players.map((id) => [id, 0]));
    this.parts = new Map(context.players.map((id) => [id, new Map()]));
  }

  /** `silent`: nada mudou no estado que os outros veem, e a sala não o reenvia. */
  abstract act(playerId: string, action: GameAction, now: number): void | 'silent';
  /** Chamado quando o prazo da etapa vence. */
  abstract advance(now: number): void;
  /** Encerra a etapa antes do prazo se ninguém mais falta. Chamado também quando alguém cai. */
  abstract settle(now: number): void;
  /** De quem a partida espera uma jogada, nos jogos de uma pessoa por vez que jogam por quem sumiu. */
  protected get awaited(): string | null {
    return null;
  }

  /** Encurta a vez de quem saiu. A sala chama depois de cada mudança. */
  hurry(now: number): void {
    const id = this.awaited;
    if (id !== null) this.deadline = this.awayDeadline(id, this.deadline, now);
  }

  protected awayDeadline(playerId: string, deadline: number, now: number): number {
    return this.context.hasLeft(playerId) ? Math.min(deadline, now + AWAY_MS) : deadline;
  }

  /** Visão de um jogador ou, com `viewer` nulo, do painel. Segredos só podem sair para o próprio dono. */
  abstract view(viewer: string | null, now: number): GameView;

  /** O que um robô faz agora. `skill`, de 0 a 1, é a chance de acertar. Nulo: nada a fazer. */
  robotMove(_id: string, _skill: number): RobotMove | null {
    return null;
  }

  scores(): ScoreEntry[] {
    return [...this.points]
      .map(([playerId, points]) => ({ playerId, points }))
      .sort((a, b) => b.points - a.points);
  }

  protected award(playerId: string, points: number, reason: PointReason): void {
    this.points.set(playerId, (this.points.get(playerId) ?? 0) + points);
    const parts = this.parts.get(playerId);
    parts?.set(reason, (parts.get(reason) ?? 0) + points);
  }

  /** Dá os pontos de uma vez, separados por motivo, e devolve a soma. */
  protected awardParts(playerId: string, parts: Partial<Record<PointReason, number>>): number {
    let total = 0;
    for (const [reason, points] of Object.entries(parts)) {
      this.award(playerId, points, reason as PointReason);
      total += points;
    }
    return total;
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
    this.explained = [...this.parts].map(([playerId, parts]) => ({
      playerId,
      parts: [...parts]
        .map(([reason, points]) => ({ reason, points }))
        .filter(({ points }) => points)
        .sort((a, b) => b.points - a.points),
    }));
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

  /** Tempo de um robô para pensar: os melhores também são os mais rápidos. */
  protected think(skill: number, minMs = 1_500, spreadMs = 5_000): number {
    return Math.round(minMs + this.context.random() * spreadMs * (1.3 - skill));
  }

  protected chance(probability: number): boolean {
    return this.context.random() < probability;
  }

  /** Uma opção: a certa, com chance `skill`, ou outra qualquer. */
  protected pick(count: number, correct: readonly number[], skill: number): number {
    const options = Array.from({ length: count }, (_, index) => index);
    const wrong = options.filter((index) => !correct.includes(index));
    const from = correct.length && (!wrong.length || this.chance(skill)) ? correct : wrong;
    return this.shuffle(from)[0]!;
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
