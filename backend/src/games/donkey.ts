import { DONKEY, type DonkeyView, type GameAction, type SuitCard } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const SLAM_MS = 5_000;
const REVEAL_MS = 7_000;
const FIRST = 100;
/** Bater à toa. */
const FALSE_SLAM = -20;
const HAND = 4;
/** Se ninguém fecha a mão, a rodada acaba sem perdedor. */
const MAX_PASSES = 40;

interface Seat {
  readonly id: string;
  hand: SuitCard[];
  pick: number | null;
  fresh: number | null;
  letters: number;
  missed: boolean;
}

const isFull = ({ hand }: Seat) => hand.every(({ rank }) => rank === hand[0]!.rank);

/** Burro: todos passam uma carta ao mesmo tempo. Com quatro iguais, bate na mesa, e o último a bater ganha uma letra. */
export class DonkeyGame extends Game {
  private round = 0;
  private step = 0;
  private passes = 0;
  private phase: DonkeyView['phase'] = 'passing';
  private readonly seats: readonly Seat[];
  private slams: string[] = [];
  private loserId: string | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.seats = this.shuffle(context.players).map((id) => ({
      id,
      hand: [],
      pick: null,
      fresh: null,
      letters: 0,
      missed: false,
    }));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    const seat = this.seats.find(({ id }) => id === playerId);
    if (action.type !== 'choose' || !seat || this.phase === 'reveal') return;
    // A batida vale na passada seguinte também: ela pode cruzar com a carta que chega.
    if (action.option === DONKEY.slam) this.slam(seat, now);
    else if (this.phase === 'passing' && action.round === this.step && action.option < HAND)
      seat.pick = action.option;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const seat = this.seats.find((item) => item.id === id);
    if (!seat || this.phase === 'reveal' || this.slams.includes(id)) return null;
    const mustSlam = this.phase === 'slamming' || isFull(seat);
    if (!mustSlam && seat.pick !== null) return null;
    return {
      key: `${this.step}-${mustSlam}`,
      delayMs: mustSlam ? this.think(skill, 700, 1_600) : this.think(skill, 900, 1_800),
      action: () => ({
        type: 'choose',
        round: this.step,
        option: mustSlam ? DONKEY.slam : this.worst(seat),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'slamming') {
      if (this.everyoneIn(new Set(this.slams))) this.close(now);
    } else if (this.phase === 'passing') {
      const ready = new Set(this.seats.filter(({ pick }) => pick !== null).map(({ id }) => id));
      if (this.everyoneIn(ready)) this.pass(now);
    }
  }

  override advance(now: number): void {
    if (this.phase === 'passing') this.pass(now);
    else if (this.phase === 'slamming') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): DonkeyView {
    const own = this.seats.find(({ id }) => id === viewer);
    const winner = this.seats.find(({ id }) => id === this.slams[0]);
    return {
      id: 'donkey',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      ready: this.seats.filter(({ pick }) => pick !== null).map(({ id }) => id),
      slams: this.slams,
      seats: this.seats.map(({ id, letters }) => ({ playerId: id, letters })),
      loserId: this.loserId,
      winnerHand: this.phase === 'reveal' && winner ? winner.hand : null,
      yourHand: own?.hand ?? [],
      yourNew: own?.fresh ?? null,
      yourPick: own?.pick ?? null,
    };
  }

  private slam(seat: Seat, now: number): void {
    if (this.slams.includes(seat.id)) return;
    if (this.phase === 'passing') {
      if (!isFull(seat)) {
        // Uma multa por passada: o dedo nervoso não paga duas vezes.
        if (!seat.missed) {
          seat.missed = true;
          this.award(seat.id, FALSE_SLAM, 'wrong');
          this.tally.add(seat.id, 'falseStarts', 1);
        }
        return;
      }
      this.phase = 'slamming';
      this.deadline = now + SLAM_MS;
    }
    this.slams.push(seat.id);
  }

  /** A carta que menos ajuda: a do valor mais raro na mão. */
  private worst({ hand }: Seat): number {
    const count = (rank: number) => hand.filter((card) => card.rank === rank).length;
    const rarest = Math.min(...hand.map(({ rank }) => count(rank)));
    const options = hand.flatMap(({ rank }, index) => (count(rank) === rarest ? [index] : []));
    return this.shuffle(options)[0]!;
  }

  private pass(now: number): void {
    // Quem fechou a mão e não viu bate no fim do tempo, em vez de desfazer o jogo.
    const late = this.seats.find((seat) => seat.pick === null && isFull(seat));
    if (late) return this.slam(late, now);
    if (++this.passes > MAX_PASSES) return this.close(now);
    const picks = this.seats.map((seat) => seat.pick ?? this.worst(seat));
    const cards = this.seats.map(({ hand }, index) => hand[picks[index]!]!);
    this.seats.forEach((seat, index) => {
      const { length } = this.seats;
      const pick = picks[index]!;
      seat.hand = seat.hand.with(pick, cards[(index + length - 1) % length]!);
      seat.fresh = pick;
      seat.pick = null;
      seat.missed = false;
    });
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private close(now: number): void {
    const { length } = this.seats;
    if (this.slams.length) {
      const late = this.seats.filter(({ id }) => !this.slams.includes(id));
      const loser = late.length
        ? this.shuffle(late)[0]!
        : this.seats.find(({ id }) => id === this.slams.at(-1))!;
      loser.letters++;
      this.loserId = loser.id;
      this.slams.forEach((id, place) => {
        const points = Math.round((FIRST * (length - 1 - place)) / (length - 1));
        this.award(id, points, place ? 'speed' : 'win');
      });
      this.tally.add(this.slams[0]!, 'firsts', 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.step++;
    this.deadline = now + REVEAL_MS;
  }

  /** Um valor por pessoa: as quatro cartas de cada um estão todas na mesa. */
  private start(now: number): void {
    const ranks = this.shuffle(Array.from({ length: 13 }, (_, index) => index + 2));
    const deck = this.shuffle(
      this.seats.flatMap((_, index) => [0, 1, 2, 3].map((suit) => ({ suit, rank: ranks[index]! }))),
    );
    this.seats.forEach((seat, index) => {
      seat.hand = deck.slice(index * HAND, (index + 1) * HAND);
      seat.pick = null;
      seat.fresh = null;
      seat.missed = false;
    });
    this.slams = [];
    this.loserId = null;
    this.passes = 0;
    this.phase = 'passing';
    this.step++;
    this.deadline = now + this.answerMs;
  }
}
