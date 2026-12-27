import { type GameContext, Game } from './game.ts';

/** Quantas voltas inteiras sem ninguém jogar encerram a partida. */
const IDLE_LAPS = 2;

/** Jogos de tabuleiro para a sala inteira, com uma pessoa por vez e sem ninguém sair. */
export abstract class RotationGame extends Game {
  protected turn: string;
  /** Muda a cada vez: uma jogada atrasada não vale para a seguinte. */
  protected step = 0;
  private idle = 0;

  constructor(context: GameContext) {
    super(context);
    this.turn = this.shuffle(context.players)[0]!;
  }

  /** Outra jogada da mesma pessoa, ou a primeira. */
  protected again(now: number): void {
    this.step++;
    this.deadline = now + this.answerMs;
  }

  protected pass(now: number): void {
    const { players, isActive } = this.context;
    const start = players.indexOf(this.turn);
    const order = players.map((_, index) => players[(start + index + 1) % players.length]!);
    this.turn = order.find(isActive) ?? order[0]!;
    this.again(now);
  }

  protected noteMove(): void {
    this.idle = 0;
  }

  /** O tempo da vez acabou. Falso: ninguém está jogando mais. */
  protected skip(now: number): boolean {
    if (++this.idle >= this.context.players.length * IDLE_LAPS) return false;
    this.pass(now);
    return true;
  }

  protected skipAbsent(now: number): void {
    const { players, isActive } = this.context;
    if (!isActive(this.turn) && players.some(isActive)) this.pass(now);
  }

  /** Colocação de cada pessoa por `countOf`, com empates dividindo a posição. */
  protected notePlaces(countOf: (playerId: string) => number): void {
    const { players } = this.context;
    for (const id of players)
      this.tally.add(id, 'place', players.filter((other) => countOf(other) > countOf(id)).length + 1); // prettier-ignore
  }
}
