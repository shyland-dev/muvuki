import { SHIRT_PHRASES, type GameAction, type ShirtsView, type Stroke } from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';
import { drawOn } from './strokes.ts';
import { TALE_IDEAS } from './tale-ideas.ts';

const WRITE_MS = 60_000;
const PAIR_MS = 60_000;
const DUEL_MS = 25_000;
const VERDICT_MS = 6_000;
const REVEAL_MS = 14_000;
/** Quantos desenhos e quantas frases cada pessoa recebe para combinar. */
const HAND = 3;
/** O que cada duelo vale para quem montou, dividido conforme os votos. */
const DUEL = 60;
/** O mesmo para quem desenhou e para quem escreveu a frase. */
const DUEL_AUTHOR = 20;
const CHAMPION = 100;
const CHAMPION_AUTHOR = 50;

interface Sketch {
  readonly playerId: string;
  strokes: Stroke[];
}
interface Phrase {
  /** Nulo: veio do banco. */
  readonly playerId: string | null;
  readonly text: string;
}
interface Shirt {
  readonly playerId: string;
  readonly sketch: Sketch;
  readonly phrase: Phrase;
  readonly fabric: number;
}

/** Desenhos de uns com frases de outros viram camisetas, que se enfrentam até sobrar uma. */
export class ShirtsGame extends Game {
  private phase: ShirtsView['phase'] = 'drawing';
  private step = 0;
  private readonly done = new Set<string>();
  private readonly sketches: Sketch[] = [];
  private drafts = new Map<string, Sketch>();
  private readonly phrases: Phrase[] = [];
  private hands = new Map<string, { sketches: Sketch[]; phrases: Phrase[] }>();
  private shirts: Shirt[] = [];
  /** Quem venceu até aqui enfrenta a próxima da fila. */
  private champion = 0;
  private duel = 0;
  private readonly votes = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.openDrawing(now);
  }

  override act(playerId: string, action: GameAction, now: number): void | 'silent' {
    if (this.phase === 'duel') return this.vote(playerId, action, now);
    if (!this.isPlaying(playerId) || this.done.has(playerId)) return;
    if (this.phase === 'drawing') {
      const draft = this.drafts.get(playerId)!;
      if (action.type !== 'seen') {
        draft.strokes = drawOn(draft.strokes, action, this.step + 1);
        return 'silent';
      }
      if (!draft.strokes.length) return;
    } else if (this.phase === 'writing') {
      if (action.type === 'lie') this.phrases.push({ playerId, text: action.text });
      const count = this.phrasesOf(playerId).length;
      if (action.type === 'seen' ? !count : count < SHIRT_PHRASES) return;
    } else {
      if (this.phase !== 'pairing' || action.type !== 'shirt') return;
      if (!this.sew(playerId, action.drawing, action.phrase)) return;
    }
    this.done.add(playerId);
    this.settle(now);
  }

  override settle(now: number): void {
    if (this.phase === 'duel') {
      const voters = this.voters.filter((id) => this.context.isActive(id));
      if (voters.length && voters.every((id) => this.votes.has(id))) this.advance(now);
    } else if (this.phase !== 'verdict' && this.phase !== 'reveal' && this.everyoneIn(this.done))
      this.advance(now);
  }

  override advance(now: number): void {
    switch (this.phase) {
      case 'drawing':
        this.sketches.push(...[...this.drafts.values()].filter(({ strokes }) => strokes.length));
        this.step++;
        if (this.step < this.rounds) return this.openDrawing(now);
        // Sem nenhum desenho, não há o que vestir.
        if (!this.sketches.length) this.finished = true;
        return this.open('writing', now + WRITE_MS);
      case 'writing':
        this.deal();
        return this.open('pairing', now + PAIR_MS);
      case 'pairing':
        for (const id of this.context.players) if (!this.done.has(id)) this.sew(id, 0, 0);
        this.shirts = this.shuffle(this.shirts);
        return this.open('duel', now + DUEL_MS);
      case 'duel':
        this.count();
        this.phase = 'verdict';
        this.deadline = now + VERDICT_MS;
        return;
      case 'verdict':
        this.champion = this.sides[this.winner]!;
        if (this.duel + 2 < this.shirts.length) {
          this.duel++;
          this.votes.clear();
          return this.open('duel', now + DUEL_MS);
        }
        this.crown();
        this.phase = 'reveal';
        this.deadline = now + REVEAL_MS;
        return;
      default:
        this.finished = true;
    }
  }

  override view(viewer: string | null, now: number): ShirtsView {
    const participating = this.isPlaying(viewer);
    const hand = participating && this.phase === 'pairing' ? this.hands.get(viewer) : undefined;
    const isDuel = this.phase === 'duel' || this.phase === 'verdict';
    const isOpen = this.phase !== 'duel';
    const show = ({ playerId, sketch, phrase, fabric }: Shirt) => ({
      strokes: sketch.strokes,
      text: phrase.text,
      fabric,
      credits: isOpen ? { playerId, artistId: sketch.playerId, writerId: phrase.playerId } : null,
    });
    const option = isDuel
      ? this.sides.findIndex((index) => this.shirts[index]!.playerId === viewer)
      : -1;
    return {
      id: 'shirts',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      step: Math.min(this.step + 1, this.rounds),
      steps: this.rounds,
      done: isDuel ? [...this.votes.keys()] : [...this.done],
      strokes: participating && this.phase === 'drawing' ? this.drafts.get(viewer)!.strokes : [],
      phrases: participating ? this.phrasesOf(viewer).map(({ text }) => text) : [],
      hand: hand
        ? {
            drawings: hand.sketches.map(({ strokes }) => strokes),
            phrases: hand.phrases.map(({ text }) => text),
          }
        : null,
      duel: isDuel
        ? {
            index: this.duel + 1,
            count: this.shirts.length - 1,
            shirts: this.sides.map((index) => show(this.shirts[index]!)),
            voters: this.voters,
            votes: isOpen ? [this.votesFor(0), this.votesFor(1)] : [],
            winner: isOpen ? this.winner : null,
          }
        : null,
      yourOption: option < 0 ? null : option,
      yourChoice: participating ? (this.votes.get(viewer) ?? null) : null,
      result:
        this.phase === 'reveal'
          ? { shirt: show(this.shirts[this.champion]!), entries: this.scores() }
          : null,
    };
  }

  /** As duas camisetas do duelo, por posição na fila. */
  private get sides(): readonly [number, number] {
    return [this.champion, this.duel + 1];
  }

  /** No empate, fica quem já estava. */
  private get winner(): 0 | 1 {
    return this.votesFor(1).length > this.votesFor(0).length ? 1 : 0;
  }

  /** Quem montou uma das duas não vota. */
  private get voters(): string[] {
    const makers = this.sides.map((index) => this.shirts[index]!.playerId);
    return this.context.players.filter((id) => !makers.includes(id));
  }

  private votesFor(side: number): string[] {
    return [...this.votes].flatMap(([id, option]) => (option === side ? [id] : []));
  }

  private phrasesOf(playerId: string): Phrase[] {
    return this.phrases.filter((phrase) => phrase.playerId === playerId);
  }

  private open(phase: ShirtsView['phase'], deadline: number): void {
    this.phase = phase;
    this.done.clear();
    this.deadline = deadline;
  }

  private openDrawing(now: number): void {
    this.drafts = new Map(
      this.context.players.map((playerId) => [playerId, { playerId, strokes: [] }]),
    );
    this.open('drawing', now + this.answerMs);
  }

  /** Cada um recebe coisas dos outros, com todas aparecendo quase o mesmo número de vezes. */
  private deal(): void {
    const missing = Math.max(0, HAND + 1 - this.phrases.length);
    for (const idea of this.shuffle(TALE_IDEAS).slice(0, missing))
      this.phrases.push({ playerId: null, text: idea[this.context.language] });
    const dealer = <T extends { readonly playerId: string | null }>(pool: readonly T[]) => {
      const uses = new Map<T, number>();
      return (playerId: string): T[] => {
        const cost = (item: T) => (item.playerId === playerId ? 1_000 : 0) + (uses.get(item) ?? 0);
        const hand = this.shuffle(pool)
          .sort((a, b) => cost(a) - cost(b))
          .slice(0, HAND);
        for (const item of hand) uses.set(item, (uses.get(item) ?? 0) + 1);
        return hand;
      };
    };
    const sketches = dealer(this.sketches);
    const phrases = dealer(this.phrases);
    this.hands = new Map(
      this.context.players.map((id) => [id, { sketches: sketches(id), phrases: phrases(id) }]),
    );
  }

  private sew(playerId: string, drawing: number, line: number): boolean {
    const hand = this.hands.get(playerId)!;
    const sketch = hand.sketches[drawing];
    const phrase = hand.phrases[line];
    if (!sketch || !phrase) return false;
    this.shirts.push({ playerId, sketch, phrase, fabric: this.shirts.length });
    return true;
  }

  private vote(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.duel + 1 || action.option > 1) return;
    if (!this.voters.includes(playerId)) return;
    this.votes.set(playerId, action.option);
    this.settle(now);
  }

  private count(): void {
    for (const side of [0, 1]) {
      const votes = this.votesFor(side).length;
      if (!votes) continue;
      const share = votes / this.votes.size;
      const { playerId, sketch, phrase } = this.shirts[this.sides[side]!]!;
      this.award(playerId, Math.round(DUEL * share), 'votes');
      this.tally.add(playerId, 'liked', votes);
      for (const author of [sketch.playerId, phrase.playerId])
        if (author) this.award(author, Math.round(DUEL_AUTHOR * share), 'votes');
    }
  }

  private crown(): void {
    const { playerId, sketch, phrase } = this.shirts[this.champion]!;
    this.award(playerId, CHAMPION, 'win');
    this.award(sketch.playerId, CHAMPION_AUTHOR, 'win');
    if (phrase.playerId) this.award(phrase.playerId, CHAMPION_AUTHOR, 'win');
    this.endRound();
  }
}
