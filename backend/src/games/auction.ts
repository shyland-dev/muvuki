import { AUCTION, type AuctionClue, type AuctionView, type GameAction } from '@muvuki/shared';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 8_000;
/** Quem não leva o lote recebe um troco, para ninguém ficar sem jogar. */
const CHANGE = 10;
const FAKE_CHANCE = 0.12;
const HIGHEST = 100;

/** Uma pista verdadeira, mas vaga, sobre o valor. */
export function clueFor(value: number, random: () => number): AuctionClue {
  const gap = (max: number) => AUCTION.step * (1 + Math.floor(random() * max));
  const kinds: AuctionClue['kind'][] = ['between'];
  if (value > 10) kinds.push('over');
  if (value < HIGHEST - 10) kinds.push('under');
  const kind = kinds[Math.floor(random() * kinds.length)]!;
  if (kind === 'over') return { kind, value: Math.max(0, value - gap(5)) };
  if (kind === 'under') return { kind, value: Math.min(HIGHEST, value + gap(5)) };
  return { kind, low: Math.max(0, value - gap(6)), high: Math.min(HIGHEST, value + gap(6)) };
}

/** Os lances iguais se anulam. Leva o maior dos que sobrarem. */
export function auctionWinner(bids: ReadonlyMap<string, number>): string | null {
  const values = [...bids.values()];
  const [best] = [...bids]
    .filter(([, bid]) => bid > 0 && values.filter((value) => value === bid).length === 1)
    .sort((a, b) => b[1] - a[1]);
  return best?.[0] ?? null;
}

export class AuctionGame extends Game {
  private round = 0;
  private phase: AuctionView['phase'] = 'bidding';
  private value = 0;
  private clues = new Map<string, AuctionClue>();
  private readonly money: Map<string, number>;
  private readonly bids = new Map<string, number>();
  private winner: string | null = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.money = new Map(context.players.map((id) => [id, AUCTION.money]));
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || this.phase !== 'bidding') return;
    if (action.round !== this.round + 1 || this.bids.has(playerId)) return;
    if (action.option > this.money.get(playerId)! || action.option % AUCTION.step) return;
    this.bids.set(playerId, action.option);
    this.settle(now);
  }

  /** Os melhores tiram da pista quanto o lote deve valer. */
  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'bidding' || this.bids.has(id)) return null;
    return {
      key: `${this.round}`,
      delayMs: this.think(skill, 2_000, 5_000),
      action: () => {
        const clue = this.clues.get(id)!;
        const [low, high] =
          clue.kind === 'between'
            ? [clue.low, clue.high]
            : clue.kind === 'over'
              ? [clue.value, HIGHEST]
              : [0, clue.value];
        const guess = this.chance(skill) ? (low + high) / 2 : this.context.random() * HIGHEST;
        const share = 0.3 + this.context.random() * 0.5;
        const steps = Math.floor(Math.min(this.money.get(id)!, guess * share) / AUCTION.step);
        return { type: 'choose', round: this.round + 1, option: steps * AUCTION.step };
      },
    };
  }

  override settle(now: number): void {
    if (this.phase === 'bidding' && this.everyoneIn(this.bids)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'bidding') this.close(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.start(now);
    }
  }

  override view(viewer: string | null, now: number): AuctionView {
    const bids = [...this.bids.values()];
    return {
      id: 'auction',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      ready: [...this.bids.keys()],
      purses: [...this.money].map(([playerId, money]) => ({ playerId, money })),
      yourClue: this.clues.get(viewer ?? '') ?? null,
      yourBid: this.bids.get(viewer ?? '') ?? null,
      result:
        this.phase === 'bidding'
          ? null
          : {
              value: this.value,
              winner: this.winner,
              bids: [...this.bids]
                .sort((a, b) => b[1] - a[1])
                .map(([playerId, bid]) => ({
                  playerId,
                  bid,
                  tied: bid > 0 && bids.filter((other) => other === bid).length > 1,
                })),
            },
    };
  }

  private close(now: number): void {
    this.winner = auctionWinner(this.bids);
    for (const [id, money] of this.money)
      this.money.set(
        id,
        id === this.winner
          ? money - this.bids.get(id)!
          : Math.min(AUCTION.maxMoney, money + CHANGE),
      );
    if (this.winner) {
      this.award(this.winner, this.value, 'money');
      this.tally.add(this.winner, 'bought', 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private start(now: number): void {
    const { random, players } = this.context;
    const steps = 2 + Math.floor(random() * (HIGHEST / AUCTION.step - 1));
    this.value = this.chance(FAKE_CHANCE) ? 0 : steps * AUCTION.step;
    this.clues = new Map(players.map((id) => [id, clueFor(this.value, random)]));
    this.bids.clear();
    this.winner = null;
    this.phase = 'bidding';
    this.deadline = now + this.answerMs;
  }
}
