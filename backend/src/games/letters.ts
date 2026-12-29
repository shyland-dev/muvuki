import type { GameAction, LettersView } from '@muvuki/shared';
import { Game, plain, type GameContext } from './game.ts';
import { STOP_LETTERS, STOP_TOPICS } from './stop-topics.ts';

const REVEAL_MS = 7_000;
const FIRST = 100;
const MAX_WORD = 24;
/** Quantas palavras de uma pessoa a mesa pode recusar por rodada, para ninguém travar o jogo. */
const MAX_VETOES = 2;

/** Uma palavra do tema por vez, cada uma com uma letra que ainda não saiu. Quem trava sai. */
export class LettersGame extends Game {
  private round = 0;
  private step = 0;
  private phase: LettersView['phase'] = 'playing';
  private topic = '';
  private readonly used = new Set<string>();
  private alive: string[] = [];
  private turn = '';
  private last: { playerId: string; word: string; letter: string } | null = null;
  private readonly vetoes = new Set<string>();
  private readonly refused = new Map<string, number>();
  private readonly places = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.build(now);
  }

  override act(playerId: string, action: GameAction, now: number): void {
    if (this.phase !== 'playing') return;
    if (action.type === 'choose' && action.round === this.step) this.veto(playerId, now);
    if (action.type !== 'word' || playerId !== this.turn) return;
    const word = action.word
      .normalize('NFC')
      .replace(/[\p{C}\p{Z}\s]+/gu, ' ')
      .trim()
      .slice(0, MAX_WORD);
    const letter = plain(word)[0];
    if (!letter || plain(word).length < 2 || !this.letters.includes(letter)) return;
    if (this.used.has(letter)) return;
    this.used.add(letter);
    this.last = { playerId, word, letter };
    this.vetoes.clear();
    // Com todas as letras gastas, a brincadeira segue com outro tema.
    if (this.used.size === this.letters.length) this.newTopic();
    this.open(this.after(playerId), now);
  }

  override settle(now: number): void {
    const { isActive, hasLeft } = this.context;
    // Se todos os que restam só caíram, espera o prazo.
    const isAway = () => hasLeft(this.turn) || (!isActive(this.turn) && this.alive.some(isActive));
    while (this.phase === 'playing' && isAway()) this.drop(now);
  }

  /** A vez também pode chegar em quem já não estava. */
  override hurry(now: number): void {
    this.settle(now);
  }

  override advance(now: number): void {
    if (this.phase === 'playing') this.drop(now);
    else if (this.round + 1 === this.rounds) this.finished = true;
    else {
      this.round++;
      this.build(now);
    }
  }

  override view(viewer: string | null, now: number): LettersView {
    const isOver = this.phase === 'reveal';
    return {
      id: 'letters',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.rounds,
      step: this.step,
      topic: this.topic,
      letters: this.letters.map((letter) => ({ letter, used: this.used.has(letter) })),
      turn: isOver ? null : this.turn,
      alive: this.alive,
      last: this.last,
      vetoes: [...this.vetoes],
      needed: this.needed,
      canVeto: !!viewer && this.canVeto(viewer),
      places: [...this.places].map(([playerId, place]) => ({ playerId, place })),
    };
  }

  private get letters(): readonly string[] {
    return STOP_LETTERS[this.context.language];
  }

  /** Mais da metade de quem não escreveu a palavra. */
  private get needed(): number {
    const voters = this.context.players.filter(
      (id) => id !== this.last?.playerId && this.context.isActive(id),
    );
    return Math.floor(voters.length / 2) + 1;
  }

  private canVeto(playerId: string): boolean {
    if (this.phase !== 'playing' || !this.last || !this.isPlaying(playerId)) return false;
    const { playerId: author } = this.last;
    return (
      author !== playerId &&
      !this.vetoes.has(playerId) &&
      (this.refused.get(author) ?? 0) < MAX_VETOES
    );
  }

  /** Recusada pela maioria, a palavra some e a vez volta para quem a escreveu. */
  private veto(playerId: string, now: number): void {
    if (!this.canVeto(playerId)) return;
    this.vetoes.add(playerId);
    if (this.vetoes.size < this.needed) return;
    const { playerId: author, letter } = this.last!;
    this.refused.set(author, (this.refused.get(author) ?? 0) + 1);
    this.used.delete(letter);
    this.last = null;
    this.open(author, now);
  }

  private after(playerId: string): string {
    return this.alive[(this.alive.indexOf(playerId) + 1) % this.alive.length]!;
  }

  private open(playerId: string, now: number): void {
    this.turn = playerId;
    this.step++;
    this.deadline = now + this.answerMs;
  }

  private newTopic(): void {
    this.topic = this.context.draw(STOP_TOPICS, 1)[0]![this.context.language];
    this.used.clear();
  }

  private build(now: number): void {
    this.alive = this.shuffle(this.context.players);
    this.places.clear();
    this.refused.clear();
    this.vetoes.clear();
    this.last = null;
    this.newTopic();
    this.phase = 'playing';
    this.open(this.alive[0]!, now);
  }

  /** O tempo acabou: a pessoa da vez sai. */
  private drop(now: number): void {
    const out = this.turn;
    const following = this.after(out);
    this.places.set(out, this.alive.length);
    this.alive = this.alive.filter((id) => id !== out);
    if (this.alive.length > 1) this.open(following, now);
    else this.close(now);
  }

  private close(now: number): void {
    this.places.set(this.alive[0]!, 1);
    const last = this.context.players.length - 1;
    for (const [id, place] of this.places) {
      const points = Math.round((FIRST * (last + 1 - place)) / last);
      this.award(id, points, place === 1 ? 'win' : 'place');
      this.tally.add(id, 'place', place);
    }
    this.endRound();
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }
}
