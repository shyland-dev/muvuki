import type { GameAction, TrumpsView } from '@muvuki/shared';
import { ANIMALS } from '@muvuki/shared';
import type { GameContext, RobotMove } from './game.ts';
import { TurnGame } from './turns.ts';

const SHOW_MS = 6_000;
const REVEAL_MS = 8_000;
const MAX_HAND = 5;
const STATS = 4;
const FIRST = 100;

/** Super Trunfo de bichos: um escolhe o atributo, todos jogam uma carta, e o maior número leva. */
export class TrumpsGame extends TurnGame {
  private phase: TrumpsView['phase'] = 'calling';
  private readonly order: string[];
  private caller = 0;
  private stat: number | null = null;
  private readonly hands = new Map<string, number[]>();
  /** A posição na mão da carta de cada um. */
  private readonly picks = new Map<string, number>();
  private readonly table = new Map<string, number>();
  private readonly won = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = this.shuffle(context.players);
    this.deal(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.step) return;
    if (this.phase === 'calling') {
      if (playerId !== this.callerId || action.option >= STATS) return;
      this.noteMove(playerId);
      this.call(action.option, now);
    } else if (this.phase === 'choosing') {
      const hand = this.hands.get(playerId);
      if (!hand || this.picks.has(playerId) || action.option >= hand.length) return;
      this.picks.set(playerId, action.option);
      this.settle(now);
    }
  }

  override robotMove(id: string, skill: number): RobotMove | null {
    const isCalling = this.phase === 'calling' && id === this.callerId;
    const isChoosing = this.phase === 'choosing' && !this.picks.has(id);
    if (!isCalling && !isChoosing) return null;
    return {
      key: `${this.step}`,
      delayMs: this.think(skill, 1_500, 2_500),
      action: () => ({
        type: 'choose',
        round: this.step,
        option: isCalling ? this.bestStat() : this.bestCard(id, skill),
      }),
    };
  }

  override settle(now: number): void {
    if (this.phase === 'choosing' && this.everyoneIn(this.picks)) this.show(now);
  }

  override advance(now: number): void {
    if (this.phase === 'calling') {
      this.noteMiss(this.callerId);
      this.call(this.bestStat(), now);
    } else if (this.phase === 'choosing') this.show(now);
    else if (this.phase === 'showing') {
      this.caller = (this.caller + 1) % this.order.length;
      if (this.hands.get(this.callerId)!.length) this.openCall(now);
      else this.close(now);
    } else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.deal(now);
    }
  }

  override view(viewer: string | null, now: number): TrumpsView {
    const isOpen = this.phase === 'showing' || this.phase === 'reveal';
    const best = Math.max(...this.won.values());
    return {
      id: 'trumps',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      callerId: this.callerId,
      stat: this.stat,
      seats: this.order.map((playerId) => ({
        playerId,
        cards: this.hands.get(playerId)!.length,
        won: this.won.get(playerId)!,
        isReady: this.picks.has(playerId),
        // As cartas da mesa só aparecem juntas.
        animal: isOpen ? (this.table.get(playerId) ?? null) : null,
        isBest:
          this.phase === 'reveal'
            ? this.won.get(playerId) === best
            : isOpen && this.takers.includes(playerId),
      })),
      yourHand: (viewer !== null && this.hands.get(viewer)) || [],
      yourPick: this.phase === 'choosing' ? (this.picks.get(viewer ?? '') ?? null) : null,
    };
  }

  private get callerId(): string {
    return this.order[this.caller]!;
  }

  private get takers(): string[] {
    const valueOf = (animal: number) => ANIMALS[animal]![this.stat!]!;
    const top = Math.max(...[...this.table.values()].map(valueOf));
    return [...this.table].filter(([, animal]) => valueOf(animal) === top).map(([id]) => id);
  }

  private deal(now: number): void {
    const size = Math.min(MAX_HAND, Math.floor(ANIMALS.length / this.order.length));
    const deck = this.shuffle(ANIMALS.map((_, animal) => animal));
    for (const id of this.order) {
      this.hands.set(id, deck.splice(0, size));
      this.won.set(id, 0);
    }
    this.caller = this.round % this.order.length;
    this.openCall(now);
  }

  private openCall(now: number): void {
    this.phase = 'calling';
    this.stat = null;
    this.table.clear();
    this.picks.clear();
    this.openTurn(this.callerId, now);
  }

  private call(stat: number, now: number): void {
    this.stat = stat;
    this.phase = 'choosing';
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private show(now: number): void {
    for (const [id, hand] of this.hands) {
      // Quem não escolheu a tempo joga uma qualquer.
      const pick = this.picks.get(id) ?? Math.floor(this.context.random() * hand.length);
      this.table.set(id, hand.splice(pick, 1)[0]!);
    }
    for (const id of this.takers) this.won.set(id, this.won.get(id)! + 1);
    this.phase = 'showing';
    this.step++;
    this.deadline = now + SHOW_MS;
  }

  private close(now: number): void {
    const best = Math.max(...this.won.values());
    for (const [id, won] of this.won) {
      this.award(id, Math.round((FIRST * won) / best), won === best ? 'win' : 'place');
      const ahead = [...this.won.values()].filter((other) => other > won).length;
      this.tally.add(id, 'place', ahead + 1);
    }
    this.endRound();
    this.phase = 'reveal';
    this.step++;
    this.deadline = now + REVEAL_MS;
  }

  /** O atributo em que a melhor carta da mão passa mais bichos. */
  private bestStat(): number {
    const hand = this.hands.get(this.callerId)!;
    const strengths = Array.from({ length: STATS }, (_, stat) =>
      Math.max(...hand.map((animal) => this.strength(animal, stat))),
    );
    return strengths.indexOf(Math.max(...strengths));
  }

  /** Joga a mais forte se ela tem boa chance; senão, guarda e gasta a mais fraca. */
  private bestCard(id: string, skill: number): number {
    const hand = this.hands.get(id)!;
    if (!this.chance(skill)) return Math.floor(this.context.random() * hand.length);
    const strengths = hand.map((animal) => this.strength(animal, this.stat!));
    const top = Math.max(...strengths);
    const wanted = top > 0.6 ? top : Math.min(...strengths);
    return strengths.indexOf(wanted);
  }

  private strength(animal: number, stat: number): number {
    const value = ANIMALS[animal]![stat]!;
    return ANIMALS.filter((other) => other[stat]! < value).length / ANIMALS.length;
  }
}
