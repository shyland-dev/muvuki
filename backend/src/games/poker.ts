import {
  POKER,
  type GameAction,
  type PokerMove,
  type PokerView,
  type SuitCard,
} from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { Game, shuffle, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 9_000;
const STREET_MS = 1_600;
/** Aumentos por etapa, para uma disputa entre dois não travar a mesa. */
const MAX_RAISES = 4;
/** O maior palpite obrigatório da primeira mão. Dobra a cada duas mãos, até o teto. */
const FIRST_BLIND = 20;
const LAST_BLIND = 160;
/** Depois de perder o tempo tantas vezes seguidas, a pessoa provavelmente saiu, e a mesa não espera mais. */
const IDLE_MISSES = 2;
const IDLE_MS = 4_000;
const SAMPLES = 50;

/** O valor de cinco cartas: a categoria e, para desempatar, as cartas por ordem de importância. */
function scoreOfFive(cards: readonly SuitCard[]): number {
  const counts = new Map<number, number>();
  for (const { rank } of cards) counts.set(rank, (counts.get(rank) ?? 0) + 1);
  const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  let ranks = groups.map(([rank]) => rank);
  const isFlush = cards.every(({ suit }) => suit === cards[0]!.suit);
  let isStraight = groups.length === 5 && ranks[0]! - ranks[4]! === 4;
  // O ás também abre a menor sequência: A, 2, 3, 4, 5.
  if (groups.length === 5 && ranks[0] === 14 && ranks[1] === 5) {
    isStraight = true;
    ranks = [5, 4, 3, 2, 1];
  }
  const [most, next] = groups.map(([, count]) => count);
  const category =
    isStraight && isFlush
      ? 8
      : most === 4
        ? 7
        : most === 3 && next === 2
          ? 6
          : isFlush
            ? 5
            : isStraight
              ? 4
              : most === 3
                ? 3
                : most === 2
                  ? next === 2
                    ? 2
                    : 1
                  : 0;
  return Array.from({ length: 5 }, (_, index) => ranks[index] ?? 0).reduce(
    (total, rank) => total * 15 + rank,
    category,
  );
}

/** A melhor mão de cinco cartas entre as que a pessoa tem. */
export function handScore(cards: readonly SuitCard[]): number {
  if (cards.length <= 5) return scoreOfFive(cards);
  return Math.max(...cards.map((_, index) => handScore(cards.toSpliced(index, 1))));
}
export const categoryOf = (score: number) => Math.floor(score / 15 ** 5);

/** Reparte o que cada um pôs na mesa. Quem apostou menos só disputa a parte que cobriu. */
export function sharePot(
  seats: readonly { readonly total: number; readonly score: number | null }[],
): number[] {
  const won = seats.map(() => 0);
  let floor = 0;
  let carry = 0;
  for (const level of [...new Set(seats.map(({ total }) => total))].sort((a, b) => a - b)) {
    if (!level) continue;
    let amount = carry;
    for (const { total } of seats) amount += Math.min(total, level) - Math.min(total, floor);
    floor = level;
    const rivals = seats.flatMap(({ total, score }, seat) =>
      total >= level && score !== null ? [{ seat, score }] : [],
    );
    carry = rivals.length ? 0 : amount;
    if (!rivals.length) continue;
    const best = Math.max(...rivals.map(({ score }) => score));
    const winners = rivals.filter(({ score }) => score === best);
    winners.forEach(({ seat }, index) => {
      won[seat]! += Math.floor(amount / winners.length) + (index < amount % winners.length ? 1 : 0);
    });
  }
  return won;
}

interface Seat {
  readonly id: string;
  chips: number;
  loan: number;
  cards: SuitCard[];
  /** Apostado nesta etapa e na mão inteira. */
  bet: number;
  total: number;
  isOut: boolean;
  hasActed: boolean;
  move: PokerMove | null;
  won: number;
  misses: number;
}

/** Texas Hold'em com fichas de mentira. Quem fica sem fichas recebe mais, que descontam no fim. */
export class PokerGame extends Game {
  private round = 0;
  private step = 0;
  private phase: PokerView['phase'] = 'playing';
  private deck: SuitCard[] = [];
  private community: SuitCard[] = [];
  private turn = 0;
  private dealer = 0;
  private high = 0;
  private minRaise = 0;
  private raises = 0;
  private isShown = false;
  private readonly seats: Seat[];

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = this.shuffle(context.players).map((id) => ({
      id,
      chips: POKER.chips,
      loan: 0,
      cards: [],
      bet: 0,
      total: 0,
      isOut: false,
      hasActed: false,
      move: null,
      won: 0,
      misses: 0,
    }));
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step) return;
    if (this.phase !== 'playing' || this.current.id !== playerId) return;
    if (action.option < 0 || action.option >= POKER.raise + this.options().raises.length) return;
    this.current.misses = 0;
    this.choose(action.option, now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.current.id !== id) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_000, 1_800),
      action: () => ({ type: 'choose', round: this.step, option: this.suggest(skill) }),
    };
  }

  override settle(): void {}

  protected override get awaited(): string | null {
    return this.phase === 'playing' ? this.current.id : null;
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      this.current.misses++;
      this.choose(this.options().call ? POKER.fold : POKER.call, now);
    } else if (this.phase === 'runout') this.nextStreet(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.deal(now);
    }
  }

  override view(viewer: string | null, now: number): PokerView {
    const own = this.seats.find(({ id }) => id === viewer);
    const isTurn = this.phase === 'playing' && this.current === own;
    const rankOf = ({ cards }: Seat) =>
      this.community.length ? categoryOf(handScore([...cards, ...this.community])) : null;
    return {
      id: 'poker',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      community: this.community,
      pot: this.seats.reduce((sum, { total }) => sum + total, 0),
      blind: this.blind,
      seats: this.seats.map((seat) => {
        const isShown = this.isShown && !seat.isOut;
        return {
          playerId: seat.id,
          chips: seat.chips,
          loan: seat.loan,
          bet: seat.bet,
          isOut: seat.isOut,
          move: seat.move,
          cards: isShown ? seat.cards : null,
          rank: isShown ? rankOf(seat) : null,
          won: seat.won,
        };
      }),
      dealer: this.seats[this.dealer]!.id,
      turn: this.phase === 'playing' ? this.current.id : null,
      yourHand: own?.cards ?? [],
      yourRank: own && !own.isOut ? rankOf(own) : null,
      options: isTurn ? { ...this.options(), max: own.bet + own.chips } : null,
    };
  }

  private get current(): Seat {
    return this.seats[this.turn]!;
  }

  private get blind(): number {
    return Math.min(LAST_BLIND, FIRST_BLIND * 2 ** Math.floor(this.round / 2));
  }

  /** Quem ainda pode apostar: não desistiu e tem fichas. */
  private get active(): Seat[] {
    return this.seats.filter(({ isOut, chips }) => !isOut && chips > 0);
  }

  private options(): { call: number; raises: number[] } {
    const { chips, bet } = this.current;
    const call = Math.min(this.high - bet, chips);
    const max = bet + chips;
    if (max <= this.high || this.raises >= MAX_RAISES || this.active.length < 2)
      return { call, raises: [] };
    const pot = this.seats.reduce((sum, { total }) => sum + total, 0);
    const raises = [this.high + this.minRaise, this.high + Math.max(this.minRaise, pot + call)];
    return { call, raises: [...new Set([...raises.filter((to) => to < max), max])] };
  }

  private put(seat: Seat, amount: number): void {
    const paid = Math.min(amount, seat.chips);
    seat.chips -= paid;
    seat.bet += paid;
    seat.total += paid;
  }

  private choose(option: number, now: number): void {
    const seat = this.current;
    const { call, raises } = this.options();
    seat.hasActed = true;
    if (option === POKER.fold) {
      seat.isOut = true;
      seat.move = 'fold';
    } else if (option === POKER.call) {
      this.put(seat, call);
      seat.move = !call ? 'check' : seat.chips ? 'call' : 'allin';
    } else {
      const to = raises[option - POKER.raise]!;
      this.put(seat, to - seat.bet);
      seat.move = seat.chips ? 'raise' : 'allin';
      this.minRaise = Math.max(this.minRaise, to - this.high);
      this.high = to;
      this.raises++;
      for (const other of this.seats) if (other !== seat) other.hasActed = false;
    }
    this.next(now);
  }

  /** Passa a vez ou, com as apostas iguais, abre a próxima etapa. */
  private next(now: number): void {
    if (this.seats.filter(({ isOut }) => !isOut).length === 1) return this.finishHand(now);
    const { length } = this.seats;
    const active = this.active;
    for (let count = 1; count <= length; count++) {
      const index = (this.turn + count) % length;
      const seat = this.seats[index]!;
      if (!active.includes(seat)) continue;
      const isBehind = seat.bet < this.high;
      if (!isBehind && (seat.hasActed || active.length === 1)) continue;
      this.turn = index;
      this.step++;
      this.deadline = now + (seat.misses < IDLE_MISSES ? this.answerMs : IDLE_MS);
      return;
    }
    if (active.length > 1 || this.community.length === 5) return this.nextStreet(now);
    // Ninguém mais aposta: as mãos aparecem e as cartas saem uma etapa por vez.
    this.isShown = true;
    this.phase = 'runout';
    this.step++;
    this.deadline = now + STREET_MS;
  }

  private nextStreet(now: number): void {
    if (this.community.length === 5) return this.finishHand(now);
    this.community.push(...this.deck.splice(0, this.community.length ? 1 : 3));
    this.step++;
    if (this.phase === 'runout') {
      this.deadline = now + STREET_MS;
      return;
    }
    for (const seat of this.seats) {
      seat.bet = 0;
      seat.hasActed = false;
      if (!seat.isOut && seat.chips) seat.move = null;
    }
    this.high = 0;
    this.raises = 0;
    this.minRaise = this.blind;
    this.turn = this.dealer;
    this.next(now);
  }

  private finishHand(now: number): void {
    const rivals = this.seats.filter(({ isOut }) => !isOut);
    this.isShown = rivals.length > 1;
    const won = sharePot(
      this.seats.map(({ isOut, total, cards }) => ({
        total,
        score: isOut ? null : this.isShown ? handScore([...cards, ...this.community]) : 0,
      })),
    );
    // A parte que ninguém cobriu só volta para quem apostou: não é ganho.
    const totals = this.seats.map(({ total }) => total).sort((a, b) => b - a);
    this.seats.forEach((seat, index) => {
      seat.chips += won[index]!;
      const extra = seat.total === totals[0] ? totals[0]! - totals[1]! : 0;
      seat.won = Math.max(0, won[index]! - extra);
      this.tally.add(seat.id, 'handsWon', seat.won ? 1 : 0, 1);
    });
    this.phase = 'reveal';
    this.step++;
    this.deadline = now + REVEAL_MS;
    if (this.round + 1 < this.rounds) return;
    for (const { id, chips, loan } of this.seats)
      this.award(id, Math.max(0, Math.round((chips - loan) / 10)), 'money');
    this.endRound();
  }

  private deal(now: number): void {
    const { length } = this.seats;
    this.deck = this.shuffle(suitDeck());
    this.community = [];
    this.isShown = false;
    this.phase = 'playing';
    this.dealer = this.round % length;
    for (const seat of this.seats) {
      if (!seat.chips) {
        seat.chips = POKER.loan;
        seat.loan += POKER.loan;
      }
      Object.assign(seat, {
        cards: this.deck.splice(0, 2),
        bet: 0,
        total: 0,
        isOut: false,
        hasActed: false,
        move: null,
        won: 0,
      });
    }
    // Entre duas pessoas, quem dá as cartas paga a aposta menor e joga primeiro.
    const small = (this.dealer + (length === 2 ? 0 : 1)) % length;
    const big = (small + 1) % length;
    for (const [index, amount] of [
      [small, this.blind / 2],
      [big, this.blind],
    ] as const) {
      this.put(this.seats[index]!, amount);
      this.seats[index]!.move = 'blind';
    }
    this.high = this.blind;
    this.minRaise = this.blind;
    this.raises = 0;
    this.turn = big;
    this.next(now);
  }

  /** Chance de vencer, jogando o resto da mão várias vezes com cartas sorteadas. */
  private odds({ cards }: Seat): number {
    const known = [...cards, ...this.community];
    const isKnown = (card: SuitCard) =>
      known.some(({ suit, rank }) => suit === card.suit && rank === card.rank);
    const rest = suitDeck().filter((card) => !isKnown(card));
    // Contra muitos, três já dizem o bastante, e a conta fica leve.
    const rivals = Math.min(3, this.seats.filter(({ isOut }) => !isOut).length - 1);
    let wins = 0;
    for (let sample = 0; sample < SAMPLES; sample++) {
      const deck = shuffle(rest, this.context.random);
      const table = [...this.community, ...deck.splice(0, 5 - this.community.length)];
      const own = handScore([...cards, ...table]);
      const best = Math.max(
        ...Array.from({ length: rivals }, () => handScore([...deck.splice(0, 2), ...table])),
      );
      wins += own > best ? 1 : own === best ? 0.5 : 0;
    }
    return wins / SAMPLES;
  }

  private suggest(skill: number): number {
    const { call, raises } = this.options();
    const pot = this.seats.reduce((sum, { total }) => sum + total, 0);
    const odds = this.odds(this.current) + (this.context.random() - 0.5) * 0.3 * (1.2 - skill);
    const wantsRaise = odds > 0.62 ? 0.7 : 0.06;
    if (raises.length && this.chance(wantsRaise)) {
      const isBold = odds > 0.88 && this.chance(0.4);
      return POKER.raise + (isBold ? raises.length - 1 : 0);
    }
    if (!call) return POKER.call;
    return odds > call / (pot + call) ? POKER.call : POKER.fold;
  }
}
