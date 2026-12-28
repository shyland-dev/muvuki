import type { BlackjackHand, BlackjackView, GameAction, SuitCard } from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 8_000;
const DEALER_STANDS = 17;
const NATURAL = 150;
const WIN = 100;
const PUSH = 50;

/** O ás vale 11 enquanto couber; figuras valem 10. */
export function handTotal(cards: readonly SuitCard[]): number {
  let total = 0;
  let aces = 0;
  for (const { rank } of cards) {
    total += rank === 14 ? 11 : Math.min(rank, 10);
    if (rank === 14) aces++;
  }
  while (total > 21 && aces--) total -= 10;
  return total;
}

/** Todos contra a banca, ao mesmo tempo e sem apostas. */
export class BlackjackGame extends Game {
  private round = 0;
  private phase: BlackjackView['phase'] = 'playing';
  private deck: SuitCard[] = [];
  private dealer: SuitCard[] = [];
  private readonly hands = new Map<string, SuitCard[]>();
  private readonly standing = new Set<string>();
  private readonly roundPoints = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (this.phase !== 'playing' || this.standing.has(playerId)) return;
    if (action.type === 'stand') this.standing.add(playerId);
    else if (action.type === 'hit') {
      const hand = this.hands.get(playerId)!;
      hand.push(this.deck.pop()!);
      if (handTotal(hand) >= 21) this.standing.add(playerId);
    } else return;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.standing.has(id)) return null;
    const hand = this.hands.get(id)!;
    // Os mais fracos às vezes param cedo ou se arriscam demais.
    const limit = this.chance(skill) ? DEALER_STANDS : this.chance(0.5) ? 13 : 19;
    return {
      key: `${this.round}-${hand.length}`,
      delayMs: this.think(skill, 1_200, 2_500),
      action: () => ({ type: handTotal(hand) < limit ? 'hit' : 'stand' }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'playing' && this.everyoneIn(this.standing)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') this.reveal(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.deal(now);
    }
  }

  override view(viewer: string | null, now: number): BlackjackView {
    const reveal = this.phase === 'reveal';
    return {
      id: 'blackjack',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      // A segunda carta da banca é segredo até o fim da rodada.
      dealer: reveal ? this.dealer : this.dealer.slice(0, 1),
      dealerTotal: handTotal(reveal ? this.dealer : this.dealer.slice(0, 1)),
      hands: this.context.players.map((playerId): BlackjackHand => {
        const cards = this.hands.get(playerId)!;
        const total = handTotal(cards);
        return {
          playerId,
          cards,
          total,
          status: total > 21 ? 'bust' : this.standing.has(playerId) ? 'stand' : 'playing',
          points: reveal ? this.roundPoints.get(playerId)! : null,
        };
      }),
    };
  }

  private deal(now: number): void {
    // Três baralhos: com doze jogadores, menos que isso poderia acabar.
    this.deck = this.shuffle([...suitDeck(), ...suitDeck(), ...suitDeck()]);
    this.dealer = this.deck.splice(0, 2);
    this.standing.clear();
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
    for (const id of this.context.players) {
      const hand = this.deck.splice(0, 2);
      this.hands.set(id, hand);
      if (handTotal(hand) === 21) this.standing.add(id);
    }
    this.settle(now);
  }

  private reveal(now: number): void {
    while (handTotal(this.dealer) < DEALER_STANDS) this.dealer.push(this.deck.pop()!);
    const dealer = handTotal(this.dealer);
    const dealerNatural = dealer === 21 && this.dealer.length === 2;
    for (const id of this.context.players) {
      const hand = this.hands.get(id)!;
      const total = handTotal(hand);
      const natural = total === 21 && hand.length === 2;
      let points = 0;
      if (natural) points = dealerNatural ? PUSH : NATURAL;
      else if (total <= 21 && !dealerNatural)
        points = dealer > 21 || total > dealer ? WIN : total === dealer ? PUSH : 0;
      this.roundPoints.set(id, points);
      this.award(id, points, points >= WIN ? 'win' : 'draw');
      this.tally.add(id, 'handsWon', points >= WIN ? 1 : 0, 1);
      if (points === NATURAL) this.tally.add(id, 'naturals', 1);
      if (points === PUSH) this.tally.add(id, 'ties', 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
