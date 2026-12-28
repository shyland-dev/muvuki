import type { GameAction, SevenHalfHand, SevenHalfView, SuitCard } from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { Game, type GameContext, type RobotMove } from './game.ts';

const REVEAL_MS = 8_000;
const LIMIT = 7.5;
const PERFECT = 150;
const WIN = 100;
const SAFE = 40;

/** O ás vale 1 e as figuras, meio ponto. */
export const halfTotal = (cards: readonly SuitCard[]) =>
  cards.reduce((sum, { rank }) => sum + (rank === 14 ? 1 : rank > 10 ? 0.5 : rank), 0);

/** Todos contra todos, ao mesmo tempo. Os outros veem quantas cartas você pediu, menos a primeira. */
export class SevenHalfGame extends Game {
  private round = 0;
  private phase: SevenHalfView['phase'] = 'playing';
  private deck: SuitCard[] = [];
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
      if (halfTotal(hand) >= LIMIT) this.standing.add(playerId);
    } else return;
    this.settle(now);
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    if (this.phase !== 'playing' || this.standing.has(id)) return null;
    const hand = this.hands.get(id)!;
    const limit = this.chance(skill) ? 5 : this.chance(0.5) ? 4 : 6.5;
    return {
      key: `${this.round}-${hand.length}`,
      delayMs: this.think(skill, 1_200, 2_500),
      action: () => ({ type: halfTotal(hand) < limit ? 'hit' : 'stand' }),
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

  override view(viewer: string | null, now: number): SevenHalfView {
    const isOver = this.phase === 'reveal';
    return {
      id: 'sevenhalf',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      hands: this.context.players.map((playerId): SevenHalfHand => {
        const cards = this.hands.get(playerId)!;
        const total = halfTotal(cards);
        // Quem estourou não tem mais o que esconder.
        const isOpen = isOver || total > LIMIT || playerId === viewer;
        return {
          playerId,
          cards: isOpen ? cards : [null, ...cards.slice(1)],
          total: isOpen ? total : null,
          status: total > LIMIT ? 'bust' : this.standing.has(playerId) ? 'stand' : 'playing',
          points: isOver ? this.roundPoints.get(playerId)! : null,
        };
      }),
    };
  }

  private deal(now: number): void {
    // Dois baralhos sem 8, 9 e 10: com doze jogadores, um só poderia acabar.
    const deck = suitDeck().filter(({ rank }) => rank < 8 || rank > 10);
    this.deck = this.shuffle([...deck, ...deck]);
    this.standing.clear();
    this.phase = 'playing';
    this.deadline = now + this.answerMs;
    for (const id of this.context.players) this.hands.set(id, [this.deck.pop()!]);
  }

  private reveal(now: number): void {
    const totals = this.context.players.map((id) => halfTotal(this.hands.get(id)!));
    const best = Math.max(0, ...totals.filter((total) => total <= LIMIT));
    this.context.players.forEach((id, index) => {
      const total = totals[index]!;
      const points = total > LIMIT ? 0 : total === LIMIT ? PERFECT : total === best ? WIN : SAFE;
      this.roundPoints.set(id, points);
      this.award(id, points, points >= WIN ? 'win' : 'place');
      this.tally.add(id, 'handsWon', points >= WIN ? 1 : 0, 1);
    });
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
