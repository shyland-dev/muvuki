import {
  TRUCO,
  TRUCO_GOAL,
  type GameAction,
  type SuitCard,
  type Team,
  type TrucoTable,
  type TrucoView,
} from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const TRICK_MS = 1_900;
const HAND_MS = 3_800;
const REVEAL_MS = 8_000;
const WIN = 100;
const REST = 50;
/** Cada ponto feito por quem perdeu. */
const PER_POINT = 4;
const ELEVEN = TRUCO_GOAL - 1;
/** Depois de perder o tempo tantas vezes seguidas, a pessoa provavelmente saiu, e a mesa não espera mais. */
const IDLE_MISSES = 2;
const IDLE_MS = 4_000;

/** Da mais fraca para a mais forte, sem 8, 9 e 10. */
const RANKS = [4, 5, 6, 7, 12, 11, 13, 14, 2, 3];
/** Ouros, espadas, copas e paus: a ordem entre as manilhas. */
const SUITS = [3, 0, 1, 2];

export const trucoDeck = () => suitDeck().filter(({ rank }) => RANKS.includes(rank));
export const manilhaOf = ({ rank }: SuitCard) => RANKS[(RANKS.indexOf(rank) + 1) % RANKS.length]!;

/** De 0 a 13. As quatro manilhas são as únicas acima de 9. */
export const strengthOf = ({ rank, suit }: SuitCard, manilha: number) =>
  rank === manilha ? RANKS.length + SUITS.indexOf(suit) : RANKS.indexOf(rank);

/** Quem ganhou a mão, `none` se ninguém, ou nulo se ela continua. Empate entrega a mão a quem fez a primeira vaza. */
export function handWinner(tricks: readonly (Team | null)[]): Team | 'none' | null {
  const [first] = tricks;
  if (tricks.length < 2) return null;
  if (first === null) {
    const winner = tricks.find((team) => team !== null);
    return winner ?? (tricks.length === 3 ? 'none' : null);
  }
  if (tricks.includes(null)) return first!;
  for (const team of [0, 1] as const)
    if (tricks.filter((item) => item === team).length === 2) return team;
  return null;
}

const nextStake = (stake: number) => (stake === 1 ? 3 : stake + 3);
const teamAt = (seat: number): Team => (seat % 2 ? 1 : 0);
const rivalOf = (team: Team): Team => (team ? 0 : 1);

interface Table {
  readonly seats: readonly string[];
  readonly hands: SuitCard[][];
  readonly score: [number, number];
  /** Vezes seguidas em que o tempo de cada lugar acabou. */
  readonly misses: number[];
  step: number;
  phase: TrucoTable['phase'];
  dealer: number;
  turn: number;
  leader: number;
  waiting: Team | null;
  vira: SuitCard;
  plays: { seat: number; card: SuitCard }[];
  tricks: (Team | null)[];
  stake: number;
  raise: number | null;
  /** Só a outra dupla pode pedir mais. */
  raiser: Team | null;
  result: TrucoTable['result'];
  deadline: number;
}

/** Truco paulista, em mesas de duas ou quatro pessoas ao mesmo tempo. */
export class TrucoGame extends Game {
  private round = 0;
  private phase: TrucoView['phase'] = 'playing';
  private tables: Table[] = [];
  private resting: string | null = null;
  private readonly order: string[];

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = this.shuffle(context.players);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const table = this.tables.find(({ seats }) => seats.includes(playerId));
    if (action.type !== 'choose' || this.phase !== 'playing' || !table) return;
    if (action.round !== table.step) return;
    const seat = table.seats.indexOf(playerId);
    if (!this.choose(table, seat, action.option, now)) return;
    table.misses[seat] = 0;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const table = this.tables.find(({ seats }) => seats.includes(id));
    if (this.phase !== 'playing' || !table) return null;
    const seat = table.seats.indexOf(id);
    const isAnswer = table.waiting === teamAt(seat);
    if (!isAnswer && !this.isTurn(table, seat)) return null;
    return {
      key: `${this.round}-${table.step}`,
      // Na resposta, quem é de carne e osso tem tempo de decidir pela dupla.
      delayMs: this.think(skill, isAnswer && table.seats.length > 2 ? 4_000 : 1_000, 2_000),
      action: () => ({
        type: 'choose',
        round: table.step,
        option: isAnswer ? this.answer(table, seat, skill) : this.suggest(table, seat, skill),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase !== 'playing') return;
    if (this.tables.every(({ phase }) => phase === 'over')) this.close(now);
    else
      this.deadline = Math.min(
        ...this.tables.filter(({ phase }) => phase !== 'over').map(({ deadline }) => deadline),
      );
  }

  /** A dupla que saiu inteira perde a mesa. Com só um fora, as cartas dele saem sozinhas. */
  override hurry(now: number): void {
    if (this.phase !== 'playing') return;
    for (const table of this.tables) {
      if (table.phase === 'over') continue;
      const { seats, waiting, turn } = table;
      const isEmpty = (team: Team) =>
        seats.every((id, seat) => teamAt(seat) !== team || this.context.hasLeft(id));
      if (isEmpty(0) || isEmpty(1)) {
        this.finish(table, isEmpty(0) ? 1 : 0);
        continue;
      }
      // Na resposta a um pedido, quem ficou na dupla decide.
      if (table.phase === 'playing' && waiting === null)
        table.deadline = this.awayDeadline(seats[turn]!, table.deadline, now);
    }
    this.settle(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') {
      for (const table of this.tables)
        if (table.phase !== 'over' && table.deadline <= now) this.expire(table, now);
      this.settle(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): TrucoView {
    const own = this.tables.find(({ seats }) => seats.includes(viewer ?? ''));
    const seat = own?.seats.indexOf(viewer!) ?? -1;
    const canSee = own && !this.isBlind(own);
    const isEleven = own?.phase === 'eleven' && own.waiting === teamAt(seat);
    return {
      id: 'truco',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      // Cada mesa tem o seu tempo.
      remainingMs: this.phase === 'reveal' ? this.remaining(now) : null,
      round: this.round + 1,
      rounds: this.rounds,
      tables: this.tables.map((table) => ({
        seats: table.seats,
        step: table.step,
        phase: table.phase,
        turn: table.phase === 'playing' ? table.seats[table.turn]! : null,
        waiting: table.waiting,
        vira: table.vira,
        manilha: manilhaOf(table.vira),
        plays: table.plays.map((play) => ({
          playerId: table.seats[play.seat]!,
          card: play.card,
        })),
        tricks: table.tricks,
        score: table.score,
        stake: table.stake,
        raise: table.raise,
        result: table.result,
        blind: this.isBlind(table),
        remainingMs: Math.max(0, table.deadline - now),
      })),
      resting: this.resting,
      yourHand: own ? own.hands[seat]!.map((card) => (canSee ? card : null)) : [],
      partnerHand: isEleven && own.seats.length > 2 ? own.hands[(seat + 2) % 4]! : [],
      canRaise: own ? this.raiseFor(own, seat) : null,
    };
  }

  private isBlind({ score }: Table): boolean {
    return score[0] === ELEVEN && score[1] === ELEVEN;
  }

  private isTurn(table: Table, seat: number): boolean {
    return table.phase === 'playing' && table.turn === seat;
  }

  /** Quanto a mão passaria a valer com o pedido deste lugar, ou nulo se ele não pode pedir. */
  private raiseFor(table: Table, seat: number): number | null {
    if (table.score.includes(ELEVEN)) return null;
    const isAnswer = table.phase === 'raised' && table.waiting === teamAt(seat);
    if (!isAnswer && (!this.isTurn(table, seat) || table.raiser === teamAt(seat))) return null;
    const next = nextStake(isAnswer ? table.raise! : table.stake);
    return next > TRUCO_GOAL ? null : next;
  }

  /** Faz a jogada, se ela valer. */
  private choose(table: Table, seat: number, option: number, now: number): boolean {
    const team = teamAt(seat);
    if (option < TRUCO.raise) {
      if (!this.isTurn(table, seat) || !table.hands[seat]![option]) return false;
      this.playCard(table, seat, option, now);
      return true;
    }
    if (option === TRUCO.raise) {
      const raise = this.raiseFor(table, seat);
      if (raise === null) return false;
      // Pedir mais já é aceitar o pedido anterior.
      if (table.raise) table.stake = table.raise;
      table.raise = raise;
      table.raiser = team;
      table.waiting = rivalOf(team);
      this.open(table, 'raised', now);
      return true;
    }
    if (table.waiting !== team) return false;
    if (option === TRUCO.run) this.endHand(table, rivalOf(team), table.stake, true, now);
    else if (option === TRUCO.accept) {
      table.stake = table.raise ?? 3;
      table.raise = null;
      table.waiting = null;
      this.open(table, 'playing', now);
    } else return false;
    return true;
  }

  private playCard(table: Table, seat: number, index: number, now: number): void {
    const [card] = table.hands[seat]!.splice(index, 1);
    table.plays.push({ seat, card: card! });
    if (table.plays.length < table.seats.length) {
      table.turn = (table.turn + 1) % table.seats.length;
      return this.open(table, 'playing', now);
    }
    const best = this.leading(table);
    const isTie = best.some(({ seat }) => teamAt(seat) !== teamAt(best[0]!.seat));
    table.tricks.push(isTie ? null : teamAt(best[0]!.seat));
    if (!isTie) table.leader = best[0]!.seat;
    this.open(table, 'trick', now, TRICK_MS);
  }

  /** As cartas mais fortes da vaza. */
  private leading({ plays, vira }: Table): Table['plays'] {
    const manilha = manilhaOf(vira);
    const top = Math.max(...plays.map(({ card }) => strengthOf(card, manilha)));
    return plays.filter(({ card }) => strengthOf(card, manilha) === top);
  }

  private endHand(
    table: Table,
    team: Team | null,
    points: number,
    ran: boolean,
    now: number,
  ): void {
    if (team !== null) table.score[team] = Math.min(TRUCO_GOAL, table.score[team] + points);
    table.seats.forEach((id, seat) =>
      this.tally.add(id, 'handsWon', team === teamAt(seat) ? 1 : 0, 1),
    );
    table.result = { team, points: team === null ? 0 : points, ran };
    table.waiting = null;
    table.raise = null;
    this.open(table, 'hand', now, HAND_MS);
  }

  /** O tempo da etapa acabou. */
  private expire(table: Table, now: number): void {
    if (table.phase === 'trick') {
      const winner = handWinner(table.tricks);
      if (winner !== null)
        return this.endHand(table, winner === 'none' ? null : winner, table.stake, false, now);
      table.plays = [];
      table.turn = table.leader;
      return this.open(table, 'playing', now);
    }
    if (table.phase === 'hand') {
      const winner = table.score.findIndex((points) => points >= TRUCO_GOAL);
      if (winner >= 0) return this.finish(table, winner ? 1 : 0);
      table.dealer = (table.dealer + 1) % table.seats.length;
      return this.deal(table, now);
    }
    const seat = table.waiting ?? table.turn;
    table.misses[seat]!++;
    const option = table.waiting === null ? this.suggest(table, seat, 0) : TRUCO.run;
    this.choose(table, seat, option, now);
  }

  private finish(table: Table, winner: Team): void {
    table.phase = 'over';
    table.step++;
    table.seats.forEach((id, seat) => {
      const isWin = teamAt(seat) === winner;
      if (isWin) this.award(id, WIN, 'win');
      else this.award(id, table.score[teamAt(seat)] * PER_POINT, 'bonus');
      this.tally.add(id, 'duels', isWin ? 1 : 0, 1);
    });
  }

  private open(table: Table, phase: Table['phase'], now: number, time?: number): void {
    table.phase = phase;
    table.step++;
    const seat = table.waiting ?? table.turn;
    const isIdle = table.misses[seat]! >= IDLE_MISSES;
    table.deadline = now + (time ?? (isIdle ? IDLE_MS : this.answerMs));
  }

  private deal(table: Table, now: number): void {
    const deck = this.shuffle(trucoDeck());
    table.seats.forEach((_, seat) => (table.hands[seat] = deck.splice(0, 3)));
    table.vira = deck.pop()!;
    table.leader = (table.dealer + 1) % table.seats.length;
    table.turn = table.leader;
    table.plays = [];
    table.tricks = [];
    table.stake = 1;
    table.raise = null;
    table.raiser = null;
    table.result = null;
    const isEleven = table.score.includes(ELEVEN) && !this.isBlind(table);
    table.waiting = isEleven ? (table.score[0] === ELEVEN ? 0 : 1) : null;
    this.open(table, isEleven ? 'eleven' : 'playing', now);
  }

  private close(now: number): void {
    if (this.resting) this.award(this.resting, REST, 'rest');
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  /** Mesas de quatro, com uma de dois se sobrar um par. Com número ímpar, alguém descansa. */
  private start(now: number): void {
    const present = this.order.filter((id) => !this.context.hasLeft(id));
    const order = present.length > 1 ? present : this.order;
    const count = order.length;
    const turns = this.round % count;
    const waiting = [...order.slice(turns), ...order.slice(0, turns)];
    this.resting = count % 2 ? waiting.pop()! : null;
    this.tables = [];
    while (waiting.length) {
      const seats = waiting.splice(0, waiting.length >= 4 ? 4 : 2);
      const table: Table = {
        seats,
        hands: [],
        score: [0, 0],
        misses: seats.map(() => 0),
        step: 0,
        phase: 'playing',
        dealer: Math.floor(this.context.random() * seats.length),
        turn: 0,
        leader: 0,
        waiting: null,
        vira: { suit: 0, rank: 4 },
        plays: [],
        tricks: [],
        stake: 1,
        raise: null,
        raiser: null,
        result: null,
        deadline: 0,
      };
      this.deal(table, now);
      this.tables.push(table);
    }
    this.phase = 'playing';
    this.settle(now);
  }

  /** De 0 a 1: as duas melhores cartas da mão, com as vazas já feitas. */
  private power(table: Table, seat: number): number {
    const manilha = manilhaOf(table.vira);
    const [best = 0, second = 0] = table.hands[seat]!.map((card) => strengthOf(card, manilha)).sort(
      (a, b) => b - a,
    );
    const team = teamAt(seat);
    const [first] = table.tricks;
    const lead = first === undefined || first === null ? 0 : first === team ? 0.2 : -0.15;
    return Math.min(1, Math.max(0, (best * 0.6 + second * 0.4) / 13 + lead));
  }

  private answer(table: Table, seat: number, skill: number): number {
    const power = this.power(table, seat) + (this.context.random() - 0.5) * 0.35 * (1.2 - skill);
    if (table.phase === 'eleven') return power > 0.5 ? TRUCO.accept : TRUCO.run;
    if (power > 0.85 && this.raiseFor(table, seat) !== null) return TRUCO.raise;
    return power > 0.52 + table.raise! * 0.012 ? TRUCO.accept : TRUCO.run;
  }

  /** Pede com mão boa, ou às vezes no blefe. Senão, a menor carta que resolve. */
  private suggest(table: Table, seat: number, skill: number): number {
    const manilha = manilhaOf(table.vira);
    const hand = table.hands[seat]!;
    if (this.isBlind(table)) return Math.floor(this.context.random() * hand.length);
    if (skill && this.raiseFor(table, seat) !== null) {
      const wants = this.power(table, seat) > 0.78 ? 0.5 : 0.04;
      if (this.chance(wants)) return TRUCO.raise;
    }
    const cards = hand
      .map((card, index) => ({ index, strength: strengthOf(card, manilha) }))
      .sort((a, b) => a.strength - b.strength);
    const [weakest] = cards;
    if (!this.chance(0.4 + skill * 0.6)) return this.shuffle(cards)[0]!.index;
    if (!table.plays.length) return cards.at(-1)!.index;
    const best = this.leading(table);
    if (best.every((play) => teamAt(play.seat) === teamAt(seat))) return weakest!.index;
    const top = strengthOf(best[0]!.card, manilha);
    return (cards.find(({ strength }) => strength > top) ?? weakest!).index;
  }
}
