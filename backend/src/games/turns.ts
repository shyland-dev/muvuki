import { Game } from './game.ts';

/** Depois de perder o tempo tantas vezes seguidas, a pessoa provavelmente saiu, e a mesa não espera mais. */
const IDLE_MISSES = 2;
const IDLE_MS = 4_000;

/** Jogos em que uma pessoa joga por vez, com um tempo curto para quem sumiu. */
export abstract class TurnGame extends Game {
  protected round = 0;
  /** Muda a cada jogada: a que chega atrasada não vale para a vez seguinte. */
  protected step = 0;
  private readonly misses = new Map<string, number>();
  private opened = { playerId: '', deadline: 0 };

  protected openTurn(playerId: string, now: number): void {
    this.step++;
    const isIdle = (this.misses.get(playerId) ?? 0) >= IDLE_MISSES;
    this.deadline = now + (isIdle ? IDLE_MS : this.answerMs);
    this.opened = { playerId, deadline: this.deadline };
  }

  /** Outra etapa (uma vaza à vista, a revelação) tem outro prazo, e não espera ninguém. */
  protected override get awaited(): string | null {
    return this.deadline === this.opened.deadline ? this.opened.playerId : null;
  }

  protected noteMove(playerId: string): void {
    this.misses.delete(playerId);
  }

  protected noteMiss(playerId: string): void {
    this.misses.set(playerId, (this.misses.get(playerId) ?? 0) + 1);
  }
}
