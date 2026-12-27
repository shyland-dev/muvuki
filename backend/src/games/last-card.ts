import {
  LIMITS,
  type CardMove,
  type ColorCard,
  type GameAction,
  type LastCardView,
} from '@muvuki/shared';
import { colorDeck } from './cards.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const HAND = 7;
/** Com muita gente, sete cartas para cada um deixariam o baralho quase vazio. */
const CROWD_HAND = 5;
const BOT_MS = 1_800;
const REVEAL_MS = 12_000;
/** Depois disso, vence quem tiver menos cartas. */
const MAX_MS = 15 * 60_000;
const WINNER = 200;
const PER_CARD = 10;
const MOVES = 8;

/** Descarte por cor ou valor; vence quem ficar sem cartas. Quem joga sozinho enfrenta dois robôs. */
export class LastCardGame extends Game {
  private phase: LastCardView['phase'] = 'playing';
  private readonly seats: readonly string[];
  private readonly hands = new Map<string, ColorCard[]>();
  private deck: ColorCard[];
  private discard: ColorCard[] = [];
  private color: number;
  private turnIndex = 0;
  private direction: 1 | -1 = 1;
  /** Carta recém-comprada que ainda pode ser jogada. */
  private drawnId: number | null = null;
  private readonly moves: CardMove[] = [];
  private winnerId: string | null = null;
  private readonly endsAt: number;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats =
      context.players.length === 1
        ? [...context.players, 'bot1', 'bot2']
        : this.shuffle(context.players);
    this.deck = this.shuffle(colorDeck());
    const size = this.seats.length > LIMITS.crowd ? CROWD_HAND : HAND;
    for (const id of this.seats) this.hands.set(id, this.deck.splice(0, size));
    // A primeira carta é sempre um número, para ninguém começar punido.
    const first = this.deck.findIndex((card) => /^\d$/.test(card.value));
    this.discard = this.deck.splice(first, 1);
    this.color = this.top.color!;
    this.endsAt = now + MAX_MS;
    this.startTurn(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (this.phase !== 'playing' || playerId !== this.turn) return;
    if (action.type === 'card.play') {
      const card = this.hands.get(playerId)!.find((item) => item.id === action.cardId);
      if (!card || !this.canPlay(card)) return;
      if (card.color === null && action.color === null) return;
      this.play(card, action.color, now);
    } else if (action.type === 'card.draw' && this.drawnId === null) {
      this.drawForTurn(now);
    } else if (action.type === 'card.pass' && this.drawnId !== null) {
      this.pass(now);
    }
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || id !== this.turn) return null;
    const { drawnId } = this;
    return {
      key: `${this.discard.length}-${this.hands.get(id)!.length}-${drawnId}`,
      delayMs: this.think(skill, 1_200, 1_800),
      action: () => {
        const card = this.bestCard();
        if (card) return { type: 'card.play', cardId: card.id, color: this.bestColor() };
        return { type: drawnId === null ? 'card.draw' : 'card.pass' };
      },
    };
  }

  /** Passa a vez de quem caiu. Se todos caíram, espera o prazo. */
  override settle(now: number): void {
    if (this.phase !== 'playing' || this.isBot(this.turn) || this.context.isActive(this.turn))
      return;
    if (this.context.players.some((id) => this.context.isActive(id))) this.pass(now);
  }

  override advance(now: number): void {
    if (this.phase === 'reveal') {
      this.finished = true;
      return;
    }
    if (now >= this.endsAt) {
      this.finish(this.fewestCards(), now);
      return;
    }
    if (this.isBot(this.turn)) this.playBot(now);
    else if (this.drawnId === null) this.drawForTurn(now, true);
    else this.pass(now);
  }

  override view(viewer: string | null, now: number): LastCardView {
    const participating = this.isPlaying(viewer);
    const hand = participating ? this.hands.get(viewer)! : [];
    const yourTurn = this.phase === 'playing' && viewer === this.turn;
    return {
      id: 'lastcard',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      seats: this.seats.map((playerId) => ({ playerId, cards: this.hands.get(playerId)!.length })),
      turn: this.phase === 'playing' ? this.turn : null,
      direction: this.direction,
      top: this.top,
      color: this.color,
      moves: this.moves,
      hand: hand.map((card) => ({ ...card, playable: yourTurn && this.canPlay(card) })),
      canDraw: yourTurn && this.drawnId === null,
      canPass: yourTurn && this.drawnId !== null,
      winnerId: this.winnerId,
    };
  }

  private get top(): ColorCard {
    return this.discard.at(-1)!;
  }

  private get turn(): string {
    return this.seats[this.turnIndex]!;
  }

  private isBot(id: string): boolean {
    return id.startsWith('bot');
  }

  private canPlay(card: ColorCard): boolean {
    if (this.drawnId !== null) return card.id === this.drawnId && this.matches(card);
    return this.matches(card);
  }

  private matches(card: ColorCard): boolean {
    return card.color === null || card.color === this.color || card.value === this.top.value;
  }

  private startTurn(now: number): void {
    this.drawnId = null;
    this.deadline = Math.min(this.endsAt, now + (this.isBot(this.turn) ? BOT_MS : this.answerMs));
  }

  private step(times = 1): void {
    const count = this.seats.length;
    this.turnIndex = (((this.turnIndex + this.direction * times) % count) + count) % count;
  }

  private play(card: ColorCard, color: number | null, now: number): void {
    const playerId = this.turn;
    const hand = this.hands.get(playerId)!.filter((item) => item !== card);
    this.hands.set(playerId, hand);
    this.discard.push(card);
    this.color = card.color ?? color!;
    if (!hand.length) {
      this.log({ playerId, card, cards: 0, victimId: null });
      this.finish(playerId, now);
      return;
    }
    if (card.value === 'reverse') this.direction = this.direction === 1 ? -1 : 1;
    // Com dois na mesa, inverter equivale a pular.
    const skips = card.value === 'skip' || (card.value === 'reverse' && this.seats.length === 2);
    const penalty = card.value === 'draw2' ? 2 : card.value === 'wild4' ? 4 : 0;
    this.step();
    if (penalty) {
      const cards = this.draw(this.turn, penalty);
      this.log({ playerId, card, cards, victimId: this.turn });
      this.step();
    } else if (skips) {
      this.log({ playerId, card, cards: 0, victimId: this.turn });
      this.step();
    } else this.log({ playerId, card, cards: 0, victimId: null });
    this.startTurn(now);
    this.settle(now);
  }

  private drawForTurn(now: number, thenPass = false): void {
    const playerId = this.turn;
    const cards = this.draw(playerId, 1);
    this.log({ playerId, card: null, cards, victimId: null });
    const drawn = this.hands.get(playerId)!.at(-1)!;
    if (cards && !thenPass && this.matches(drawn)) this.drawnId = drawn.id;
    else this.pass(now);
  }

  private pass(now: number): void {
    this.step();
    this.startTurn(now);
    this.settle(now);
  }

  private playBot(now: number): void {
    const card = this.bestCard();
    if (card) this.play(card, this.bestColor(), now);
    else if (this.drawnId === null) this.drawForTurn(now);
    else this.pass(now);
  }

  /** Guarda os curingas para quando não houver outra saída. */
  private bestCard(): ColorCard | undefined {
    const hand = this.hands.get(this.turn)!;
    return (
      hand.find((item) => item.color !== null && this.canPlay(item)) ??
      hand.find((item) => this.canPlay(item))
    );
  }

  /** A cor que mais aparece na mão. */
  private bestColor(): number {
    const hand = this.hands.get(this.turn)!;
    const counts = [0, 1, 2, 3].map((color) => hand.filter((item) => item.color === color).length);
    return counts.indexOf(Math.max(...counts));
  }

  /** Compra até `count` cartas e devolve quantas saíram: o monte pode acabar. */
  private draw(playerId: string, count: number): number {
    if (this.deck.length < count) {
      this.deck.unshift(...this.shuffle(this.discard.slice(0, -1)));
      this.discard = [this.top];
    }
    const cards = this.deck.splice(-count);
    this.hands.get(playerId)!.push(...cards);
    return cards.length;
  }

  private log(move: CardMove): void {
    this.moves.unshift(move);
    this.moves.splice(MOVES);
  }

  private fewestCards(): string {
    return [...this.seats].sort(
      (a, b) => this.hands.get(a)!.length - this.hands.get(b)!.length,
    )[0]!;
  }

  private finish(winnerId: string, now: number): void {
    this.winnerId = winnerId;
    for (const id of this.context.players) {
      const cards = this.hands.get(id)!.length;
      if (id === winnerId) this.award(id, WINNER, 'win');
      else this.award(id, Math.max(0, 100 - PER_CARD * cards), 'hand');
      if (!cards) this.tally.add(id, 'emptyHand', 1);
      else this.tally.add(id, 'cardsLeft', cards);
    }
    this.endRound();
    this.phase = 'reveal';
    this.drawnId = null;
    this.deadline = now + REVEAL_MS;
  }
}
