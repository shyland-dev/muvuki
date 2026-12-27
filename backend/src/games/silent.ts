import type { GameAction, SilentView } from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';

const REVEAL_MS = 6_000;
const LIVES = 3;
const HIGHEST = 100;
const PILE = 6;
const PER_CARD = 10;
const PER_ROUND = 50;

/** Números secretos em ordem crescente, sem ninguém falar. Um erro custa uma vida do grupo. */
export class SilentGame extends Game {
  private round = 0;
  private phase: SilentView['phase'] = 'playing';
  private lives = LIVES;
  private hands = new Map<string, number[]>();
  private pile: { playerId: string; value: number }[] = [];
  private mistake: SilentView['mistake'] = null;
  private won: boolean | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'playing') return;
    const hand = this.hands.get(playerId)!;
    const value = hand[0];
    // Só o menor da mão pode sair: o número evita que um toque atrasado jogue outro.
    if (value === undefined || value !== action.option || action.round !== this.round + 1) return;
    hand.shift();
    this.pile.unshift({ playerId, value });
    const skipped: { playerId: string; value: number }[] = [];
    for (const [id, cards] of this.hands)
      while (cards.length && cards[0]! < value)
        skipped.push({ playerId: id, value: cards.shift()! });
    if (skipped.length) {
      this.lives--;
      this.mistake = { playerId, value, skipped: skipped.sort((a, b) => a.value - b.value) };
    } else this.award(playerId, PER_CARD, 'mission');
    this.tally.add(playerId, 'right', skipped.length ? 0 : 1, 1);
    if (!this.lives) this.close(false, now);
    else this.settle(now);
  }

  /** Os números de quem caiu saem da rodada: ninguém tem como adivinhar que eles existem. */
  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    const active = [...this.hands.keys()].filter((id) => this.context.isActive(id));
    if (!active.length) return;
    for (const [id, cards] of this.hands) if (!this.context.isActive(id)) cards.length = 0;
    if ([...this.hands.values()].every((cards) => !cards.length)) this.close(true, now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') this.close(false, now);
    else if (!this.won || this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): SilentView {
    return {
      id: 'silent',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      lives: this.lives,
      pile: this.pile.slice(0, PILE),
      hands: [...this.hands].map(([playerId, cards]) => ({ playerId, count: cards.length })),
      mistake: this.mistake,
      won: this.won,
      yourCards: this.isPlaying(viewer) ? this.hands.get(viewer)! : [],
    };
  }

  private close(won: boolean, now: number): void {
    this.won = won;
    // Cada rodada é mais difícil e vale mais. As vidas que sobram contam no fim.
    if (won)
      for (const id of this.context.players)
        this.award(
          id,
          PER_ROUND * (this.round + 1) + (this.round + 1 === this.rounds ? this.lives * 50 : 0),
          'win',
        );
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    const numbers = this.shuffle(Array.from({ length: HIGHEST }, (_, index) => index + 1));
    this.hands = new Map(
      this.context.players.map((id) => [
        id,
        numbers.splice(0, this.round + 1).sort((a, b) => a - b),
      ]),
    );
    this.pile = [];
    this.mistake = null;
    this.won = null;
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
  }
}
