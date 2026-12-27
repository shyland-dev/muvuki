import { CHEAT, type CheatView, type GameAction, type SuitCard } from '@muvuki/shared';
import { CardGame } from './card-game.ts';
import { suitDeck } from './cards.ts';
import type { GameContext, RobotMove } from './game.ts';

const DOUBT_MS = 7_000;
const OPENED_MS = 4_500;
/** Com mais gente, dois baralhos e mãos menores: a volta demora mais. */
const ONE_DECK = 6;
const HAND = [8, 5] as const;
/** Depois de tantas jogadas, vence quem tem menos cartas. */
const MAX_TURNS = 60;

/** A sequência anunciada: do ás ao rei e de volta. */
export const cheatRank = (turns: number) => (turns % 13 ? (turns % 13) + 1 : 14);

type Phase = 'playing' | 'doubting' | 'opened';

/** Duvido: cartas viradas para baixo, um valor anunciado e a coragem de chamar a mentira. */
export class CheatGame extends CardGame {
  private phase: Phase = 'playing';
  private turns = 0;
  private pile: SuitCard[] = [];
  private claim: { seat: number; cards: SuitCard[]; rank: number } | null = null;
  private believers = new Set<string>();
  private result: CheatView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (this.isOver) return;
    if (action.type === 'cells' && action.round === this.step) {
      const cards = [...new Set(action.values)];
      const isValid = cards.every((index) => index < this.current.hand.length);
      if (this.phase !== 'playing' || !this.isTurnOf(playerId) || !isValid) return;
      if (!cards.length || cards.length > CHEAT.max) return;
      this.noteMove(playerId);
      this.play(cards, now);
    } else if (action.type === 'choose' && action.round === this.step) {
      if (this.phase !== 'doubting' || !this.canJudge(playerId)) return;
      if (action.option === CHEAT.doubt) this.open(playerId, now);
      else {
        this.believers.add(playerId);
        this.settle(now);
      }
    }
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.isOver) return null;
    if (this.phase === 'playing' && this.isTurnOf(id))
      return {
        key: `${this.step}`,
        delayMs: this.think(skill, 1_200, 2_000),
        action: () => ({ type: 'cells', round: this.step, values: this.suggest() }),
      };
    if (this.phase !== 'doubting' || !this.canJudge(id)) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_500, 2_500),
      action: () => ({
        type: 'choose',
        round: this.step,
        option: this.chance(this.suspicion(id)) ? CHEAT.doubt : CHEAT.believe,
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'doubting' || this.isOver) return;
    const claimer = this.seats[this.claim!.seat]!.id;
    if (this.everyoneIn(new Set([...this.believers, claimer]))) this.next(now);
  }

  override advance(now: number): void {
    if (this.isOver) this.nextRound(now);
    else if (this.phase !== 'playing') this.next(now);
    else {
      this.noteMiss(this.current.id);
      this.play(this.suggest(), now);
    }
  }

  override view(viewer: string | null, now: number): CheatView {
    const common = this.common('cheat', viewer, now);
    const { claim } = this;
    return {
      ...common,
      phase: this.isOver ? 'reveal' : this.phase,
      turn: this.phase === 'playing' ? common.turn : null,
      rank: cheatRank(this.turns),
      pile: this.pile.length,
      claim: claim && {
        playerId: this.seats[claim.seat]!.id,
        count: claim.cards.length,
        rank: claim.rank,
      },
      believers: [...this.believers],
      result: this.result,
    };
  }

  private canJudge(id: string): boolean {
    const isSeated = this.seats.some((seat) => seat.id === id);
    return isSeated && this.seats[this.claim!.seat]!.id !== id && !this.believers.has(id);
  }

  private play(indexes: readonly number[], now: number): void {
    const { hand } = this.current;
    const cards = indexes.map((index) => hand[index]!);
    this.current.hand = hand.filter((_, index) => !indexes.includes(index));
    this.pile.push(...cards);
    this.claim = { seat: this.turn, cards, rank: cheatRank(this.turns) };
    this.believers.clear();
    this.result = null;
    this.phase = 'doubting';
    this.step++;
    this.deadline = now + DOUBT_MS;
  }

  private open(doubterId: string, now: number): void {
    const { seat, cards, rank } = this.claim!;
    const isLie = cards.some((card) => card.rank !== rank);
    const taker = isLie ? this.seats[seat]! : this.seats.find(({ id }) => id === doubterId)!;
    this.result = { cards, doubterId, takerId: taker.id, taken: this.pile.length };
    taker.hand = [...taker.hand, ...this.pile].sort((a, b) => a.rank - b.rank || a.suit - b.suit);
    this.pile = [];
    this.phase = 'opened';
    this.step++;
    this.deadline = now + OPENED_MS;
  }

  private next(now: number): void {
    this.turns++;
    this.phase = 'playing';
    if (!this.current.hand.length || this.turns >= MAX_TURNS) {
      this.rank(({ hand }) => hand.length);
      return this.close(now);
    }
    this.openSeat(this.after(this.turn), now);
  }

  protected override deal(now: number): void {
    const isBig = this.seats.length > ONE_DECK;
    const deck = this.shuffle(isBig ? [...suitDeck(), ...suitDeck()] : suitDeck());
    this.handOut(deck, HAND[isBig ? 1 : 0], (hand) =>
      hand.sort((a, b) => a.rank - b.rank || a.suit - b.suit),
    );
    this.phase = 'playing';
    this.turns = 0;
    this.pile = [];
    this.claim = null;
    this.result = null;
    this.believers.clear();
    this.openSeat(this.round % this.seats.length, now);
  }

  /** A verdade, se der. Sem o valor da vez, uma mentira pequena. */
  private suggest(): number[] {
    const { hand } = this.current;
    const rank = cheatRank(this.turns);
    const all = hand.map((_, index) => index);
    const right = all.filter((index) => hand[index]!.rank === rank).slice(0, CHEAT.max);
    if (right.length) return right;
    return this.shuffle(all).slice(0, hand.length > 2 && this.chance(0.3) ? 2 : 1);
  }

  private suspicion(id: string): number {
    const { cards, rank, seat } = this.claim!;
    const own = this.seats.find((item) => item.id === id)!.hand;
    const known = own.filter((card) => card.rank === rank).length;
    const copies = this.seats.length > ONE_DECK ? 8 : 4;
    if (known + cards.length > copies) return 1;
    // A mesa inteira desconfia junta: a chance de cada um cai com o número de pessoas.
    const crowd = this.seats.length - 1;
    if (!this.seats[seat]!.hand.length) return Math.min(1, 1.6 / crowd);
    return (0.25 + 0.15 * (cards.length - 1) + 0.15 * known) / crowd;
  }
}
