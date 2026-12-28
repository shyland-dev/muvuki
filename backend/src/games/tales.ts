import { TALE_CARDS, type GameAction, type PointReason, type TaleView } from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';
import { TALE_IDEAS } from './tale-ideas.ts';

const REVEAL_MS = 16_000;
const HAND = 5;
/** Com pouca gente, cartas do baralho completam a mesa: sem elas, seria fácil demais. */
const MIN_TABLE = 5;
const IDEAS = 3;
const FOUND = 100;
const GOOD_CLUE = 100;
/** Para todos os outros quando a pista foi óbvia ou impossível. */
const CONSOLATION = 50;
const FOOLED = 30;

/**
 * Mil Histórias: um conta algo sobre uma carta da própria mão, os outros põem na mesa uma que combine, e todos
 * procuram a original. A pista só vale para quem a deu se alguém achar a carta e alguém errar.
 */
export class TalesGame extends Game {
  private readonly tellers: readonly string[];
  private readonly deck: number[];
  private readonly hands: ReadonlyMap<string, number[]>;
  private round = 0;
  private phase: TaleView['phase'] = 'clue';
  private clue: string | null = null;
  private ideas: readonly string[] = [];
  private readonly played = new Map<string, number>();
  private table: number[] = [];
  private readonly choices = new Map<string, number>();
  private result: TaleView['result'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    const order = this.shuffle(context.players);
    this.tellers = Array.from({ length: this.rounds }, (_, index) => order[index % order.length]!);
    this.deck = this.shuffle(Array.from({ length: TALE_CARDS }, (_, card) => card));
    this.hands = new Map(context.players.map((id) => [id, this.deck.splice(0, HAND)]));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if ('round' in action && action.round !== this.round + 1) return;
    const isTeller = playerId === this.tellerId;
    if (action.type === 'tale' && !this.played.has(playerId)) {
      if (!this.hands.get(playerId)?.includes(action.card)) return;
      if (this.phase === 'clue' && isTeller && action.clue)
        this.tell(action.card, action.clue, now);
      else if (this.phase === 'picking' && !isTeller) {
        this.play(playerId, action.card);
        this.settle(now);
      }
    } else if (action.type === 'choose' && this.phase === 'voting' && !isTeller) {
      const card = this.table[action.option];
      if (card === undefined || card === this.played.get(playerId)) return;
      if (this.choices.get(playerId) === action.option) return;
      this.choices.set(playerId, action.option);
      this.register(playerId, now);
      this.settle(now);
    }
  }

  override settle(now: number): void {
    // Sem quem conte, a rodada não anda.
    if (this.phase === 'clue' && !this.context.isActive(this.tellerId)) return this.advance(now);
    const done = this.phase === 'picking' ? this.played : this.phase === 'voting' && this.choices;
    if (!done) return;
    const others = this.others.filter((id) => this.context.isActive(id));
    if (others.length && others.every((id) => done.has(id))) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'clue') {
      // Quem não contou a tempo joga uma carta e uma ideia sorteadas.
      this.tell(this.randomCard(this.tellerId), this.ideas[0]!, now);
    } else if (this.phase === 'picking') {
      for (const id of this.others) if (!this.played.has(id)) this.play(id, this.randomCard(id));
      const missing = Math.max(0, MIN_TABLE - this.played.size);
      this.table = this.shuffle([...this.played.values(), ...this.deck.splice(0, missing)]);
      this.phase = 'voting';
      this.openAnswers(now);
      this.deadline = now + this.answerMs;
    } else if (this.phase === 'voting') {
      this.result = this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      // As cartas usadas voltam para o fim do baralho, e cada mão recebe uma nova.
      this.deck.push(...this.table);
      for (const hand of this.hands.values()) hand.push(...this.deck.splice(0, HAND - hand.length));
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): TaleView {
    const participating = this.isPlaying(viewer);
    const yourCard = participating ? (this.played.get(viewer) ?? null) : null;
    const yourOption = yourCard === null ? -1 : this.table.indexOf(yourCard);
    return {
      id: 'tales',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      tellerId: this.tellerId,
      clue: this.clue,
      ideas: viewer === this.tellerId && this.phase === 'clue' ? this.ideas : [],
      hand: participating ? this.hands.get(viewer)! : [],
      yourCard,
      table: this.table,
      yourOption: yourOption < 0 ? null : yourOption,
      yourChoice: participating ? (this.choices.get(viewer) ?? null) : null,
      done: [...(this.phase === 'voting' ? this.choices : this.played).keys()],
      result: this.result,
    };
  }

  private get tellerId(): string {
    return this.tellers[this.round]!;
  }

  private get others(): string[] {
    return this.context.players.filter((id) => id !== this.tellerId);
  }

  private start(now: number): void {
    this.phase = 'clue';
    this.clue = null;
    this.result = null;
    this.played.clear();
    this.choices.clear();
    this.table = [];
    this.ideas = this.shuffle(TALE_IDEAS)
      .slice(0, IDEAS)
      .map((idea) => idea[this.context.language]);
    this.deadline = now + this.answerMs;
  }

  private tell(card: number, clue: string, now: number): void {
    this.play(this.tellerId, card);
    this.clue = clue;
    this.phase = 'picking';
    this.deadline = now + this.answerMs;
  }

  private play(playerId: string, card: number): void {
    const hand = this.hands.get(playerId)!;
    hand.splice(hand.indexOf(card), 1);
    this.played.set(playerId, card);
  }

  private randomCard(playerId: string): number {
    return this.shuffle(this.hands.get(playerId)!)[0]!;
  }

  private grade(): TaleView['result'] {
    const right = this.table.indexOf(this.played.get(this.tellerId)!);
    const authors = this.table.map(
      (card) => [...this.played].find(([, played]) => played === card)?.[0] ?? null,
    );
    const votes = [...this.choices.values()];
    const found = votes.filter((option) => option === right).length;
    const verdict = !found ? 'none' : found === votes.length ? 'all' : 'some';
    const isRight = (id: string) => this.choices.get(id) === right;
    const bonuses = verdict === 'some' ? this.speedBonus(isRight) : new Map<string, number>();
    if (verdict === 'some') this.noteFirst(isRight);
    const entries = this.context.players.map((playerId) => {
      const option = authors.indexOf(playerId);
      const isTeller = playerId === this.tellerId;
      const fooled = isTeller ? 0 : votes.filter((vote) => vote === option).length;
      if (!isTeller) {
        this.tally.add(playerId, 'right', isRight(playerId) ? 1 : 0, 1);
        this.tally.add(playerId, 'fooled', fooled);
      }
      const parts: Partial<Record<PointReason, number>> = isTeller
        ? { clues: verdict === 'some' ? GOOD_CLUE : 0 }
        : {
            right: verdict === 'some' && isRight(playerId) ? FOUND : 0,
            speed: bonuses.get(playerId) ?? 0,
            bonus: verdict === 'some' ? 0 : CONSOLATION,
            fooled: fooled * FOOLED,
          };
      return {
        playerId,
        choice: this.choices.get(playerId) ?? null,
        points: this.awardParts(playerId, parts),
      };
    });
    return { right, verdict, authors, entries: entries.sort((a, b) => b.points - a.points) };
  }
}
