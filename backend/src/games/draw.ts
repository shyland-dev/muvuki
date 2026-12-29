import type { DrawView, GameAction, Language, Localized, Stroke } from '@muvuki/shared';
import { DRAW_WORDS } from './draw-words.ts';
import { Game, isClose, plain, type GameContext } from './game.ts';

const CHOOSE_MS = 15_000;
const REVEAL_MS = 8_000;
const CORRECT = 100;
/** Quem desenha ganha isto se todos acertarem. */
const ARTIST = 150;
const MISSES = 30;
const CHOICES = 3;
/** Quantas vezes dá para trocar as palavras antes de desenhar. */
const SKIPS = 2;
/** Quando cada letra aparece para ajudar, na parte do tempo que ainda falta. */
const HINTS = [0.5, 0.25];
/** Limite do desenho, para o estado enviado às telas continuar pequeno. */
const MAX_NUMBERS = 8_000;

/** "Um gato" vale como "gato". */
const ARTICLES: Localized<RegExp> = {
  pt: /^(um|uma|o|a|os|as)\s+/i,
  en: /^(a|an|the)\s+/i,
  es: /^(un|una|el|la|los|las)\s+/i,
};
const LETTER = /[\p{L}\p{N}]/u;
const answer = (text: string, language: Language) =>
  plain(text.trim().replace(ARTICLES[language], ''));

/** Um desenha no aparelho, o painel mostra e os outros adivinham. */
export class DrawGame extends Game {
  private readonly order: string[];
  /** As palavras à escolha de quem vai desenhar, cada uma com os nomes aceitos. */
  private choices: readonly (readonly string[])[] = [];
  private skips = 0;
  private names: readonly string[] = [];
  private round = 0;
  private phase: DrawView['phase'] = 'choosing';
  /** O fim do desenho: antes dele, o prazo da etapa é o da próxima dica. */
  private endsAt = 0;
  /** As posições das letras já mostradas. */
  private readonly hints = new Set<number>();
  private strokes: Stroke[] = [];
  private readonly solved = new Set<string>();
  private misses: { playerId: string; text: string; isClose: boolean }[] = [];
  private entries: DrawView['entries'] = null;
  private readonly past: DrawView['past'][number][] = [];

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = Array.from({ length: this.rounds }, () => this.shuffle(context.players)).flat();
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void | 'silent' {
    if (this.phase === 'choosing') return this.choose(playerId, action, now);
    if (this.phase !== 'drawing') return;
    if (playerId === this.artistId) return this.draw(action);
    if (action.type !== 'word' || this.solved.has(playerId)) return;
    const { language } = this.context;
    const guess = answer(action.word, language);
    if (!guess) return;
    const names = this.names.map((name) => answer(name, language));
    if (names.includes(guess)) {
      this.solved.add(playerId);
      this.register(playerId, now);
      this.settle(now);
    } else {
      const text = action.word.trim();
      const miss = { playerId, text, isClose: names.some((name) => isClose(guess, name)) };
      this.misses = [miss, ...this.misses].slice(0, MISSES);
    }
  }

  override settle(now: number): void {
    // Com todos fora, a partida espera alguém voltar.
    if (!this.context.players.some((id) => this.context.isActive(id))) return;
    if (this.phase === 'choosing' && !this.context.isActive(this.artistId)) this.next(now);
    if (this.phase !== 'drawing') return;
    const guessers = this.guessers.filter((id) => this.context.isActive(id));
    const isOver = guessers.length > 0 && guessers.every((id) => this.solved.has(id));
    // Sem quem desenhe, a rodada não anda.
    if (isOver || !this.context.isActive(this.artistId)) this.close(now);
  }

  override advance(now: number): void {
    // Sem escolha, vale a primeira palavra.
    if (this.phase === 'choosing') this.open(0, now);
    else if (this.phase === 'reveal') this.next(now);
    else if (now >= this.endsAt) this.close(now);
    else this.hint();
  }

  override view(viewer: string | null, now: number): DrawView {
    const word = this.names[0] ?? '';
    const isArtist = viewer === this.artistId;
    const knows = this.phase === 'reveal' || (viewer !== null && this.solved.has(viewer));
    return {
      id: 'draw',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.phase === 'drawing' ? Math.max(0, this.endsAt - now) : this.remaining(now),
      round: this.round + 1,
      rounds: this.order.length,
      artistId: this.artistId,
      choices: isArtist && this.phase === 'choosing' ? this.choices.map(([name]) => name!) : [],
      skips: this.skips,
      word: word && (isArtist || knows) ? word : null,
      blanks: [...word]
        .map((letter, index) => (this.hints.has(index) ? letter : letter.replace(LETTER, '_')))
        .join(''),
      strokes: isArtist || viewer === null || !this.context.hasScreen() ? this.strokes : [],
      solved: [...this.solved],
      // Um quase acerto entregaria a palavra a quem ainda procura.
      misses: this.misses.map(({ playerId, text, isClose }) => ({
        playerId,
        text: isClose && !isArtist && !knows && viewer !== playerId ? null : text,
        isClose,
      })),
      past: this.past,
      entries: this.entries,
    };
  }

  private get artistId(): string {
    return this.order[this.round]!;
  }

  private get guessers(): string[] {
    return this.context.players.filter((id) => id !== this.artistId);
  }

  /** Abre a vez de quem desenha: primeiro a escolha da palavra. */
  private start(now: number): void {
    this.phase = 'choosing';
    this.names = [];
    this.strokes = [];
    this.solved.clear();
    this.hints.clear();
    this.misses = [];
    this.entries = null;
    this.skips = SKIPS;
    this.offer(now);
  }

  private offer(now: number): void {
    this.choices = this.context
      .draw(DRAW_WORDS, CHOICES)
      .map((names) => names[this.context.language]);
    this.deadline = now + CHOOSE_MS;
  }

  /** Uma das palavras ou, com o número seguinte, outras no lugar delas. */
  private choose(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.round + 1) return;
    if (playerId !== this.artistId) return;
    if (action.option < this.choices.length) return this.open(action.option, now);
    if (action.option > CHOICES || !this.skips) return;
    this.skips--;
    this.offer(now);
  }

  private open(option: number, now: number): void {
    this.names = this.choices[option]!;
    this.phase = 'drawing';
    this.openAnswers(now);
    this.endsAt = now + this.answerMs;
    this.planHint();
  }

  private get letters(): number[] {
    return [...this.names[0]!].flatMap((letter, index) => (LETTER.test(letter) ? [index] : []));
  }

  /** Palavras curtas não têm dica, e as longas têm duas. */
  private planHint(): void {
    const { length } = this.letters;
    const share = HINTS.slice(0, Math.floor(length / 4))[this.hints.size];
    this.deadline = this.endsAt - (share ?? 0) * this.answerMs;
  }

  private hint(): void {
    const hidden = this.letters.filter((index) => !this.hints.has(index));
    this.hints.add(this.shuffle(hidden)[0]!);
    this.planHint();
  }

  private close(now: number): void {
    this.entries = this.grade();
    this.endRound();
    this.past.unshift({
      playerId: this.artistId,
      word: this.names[0]!,
      solved: this.solved.size,
      guessers: this.guessers.length,
    });
    this.phase = 'reveal';
    this.deadline = now + REVEAL_MS;
  }

  private next(now: number): void {
    do this.round++;
    while (this.round < this.order.length && !this.context.isActive(this.artistId));
    if (this.round < this.order.length) return this.start(now);
    this.round = this.order.length - 1;
    this.finished = true;
  }

  private draw(action: GameAction): void | 'silent' {
    if (action.type === 'stroke.undo') this.strokes = this.strokes.slice(0, -1);
    if (action.type === 'stroke.clear') this.strokes = [];
    if (action.type !== 'stroke') return;
    const { round, isNew, stroke } = action;
    const size = this.strokes.reduce((sum, { points }) => sum + points.length, 0);
    if (round !== this.round + 1 || size + stroke.points.length > MAX_NUMBERS) return 'silent';
    const last = this.strokes.at(-1);
    if (isNew || !last) this.strokes = [...this.strokes, stroke];
    else
      this.strokes = [
        ...this.strokes.slice(0, -1),
        { ...last, points: [...last.points, ...stroke.points] },
      ];
    // Quem desenha já tem o traço na tela.
    this.context.toViewers({ type: 'stroke', round, isNew: isNew || !last, stroke }, this.artistId);
    return 'silent';
  }

  private grade(): DrawView['entries'] {
    const isRight = (id: string) => this.solved.has(id);
    const bonuses = this.speedBonus(isRight);
    const { guessers } = this;
    this.noteFirst(isRight);
    this.tally.add(this.artistId, 'drawn', this.solved.size, guessers.length);
    for (const id of guessers) {
      this.tally.add(id, 'right', isRight(id) ? 1 : 0, 1);
      if (isRight(id)) this.tally.add(id, 'averageTime', this.timeOf(id)!);
    }
    return this.context.players
      .map((playerId) => {
        const points = this.awardParts(
          playerId,
          playerId === this.artistId
            ? { drawn: Math.round((ARTIST * this.solved.size) / guessers.length) }
            : { right: isRight(playerId) ? CORRECT : 0, speed: bonuses.get(playerId) ?? 0 },
        );
        return { playerId, points, timeMs: this.timeOf(playerId) };
      })
      .sort((a, b) => b.points - a.points);
  }
}
