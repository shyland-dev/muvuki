import type { DrawView, GameAction, Language, Localized, Stroke } from '@muvuki/shared';
import { DRAW_WORDS } from './draw-words.ts';
import { Game, plain, type GameContext } from './game.ts';

const REVEAL_MS = 8_000;
const CORRECT = 100;
/** Quem desenha ganha isto se todos acertarem. */
const ARTIST = 150;
const MISSES = 6;
/** Limite do desenho, para o estado enviado às telas continuar pequeno. */
const MAX_NUMBERS = 8_000;

/** "Um gato" vale como "gato". */
const ARTICLES: Localized<RegExp> = {
  pt: /^(um|uma|o|a|os|as)\s+/i,
  en: /^(a|an|the)\s+/i,
  es: /^(un|una|el|la|los|las)\s+/i,
};
const answer = (text: string, language: Language) =>
  plain(text.trim().replace(ARTICLES[language], ''));

/** Um desenha no aparelho, o painel mostra e os outros adivinham. */
export class DrawGame extends Game {
  private readonly order: string[];
  private readonly words: readonly (readonly string[])[];
  private round = 0;
  private phase: DrawView['phase'] = 'drawing';
  private strokes: Stroke[] = [];
  private readonly solved = new Set<string>();
  private misses: DrawView['misses'] = [];
  private entries: DrawView['entries'] = null;

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = Array.from({ length: this.rounds }, () => this.shuffle(context.players)).flat();
    this.words = context
      .draw(DRAW_WORDS, this.order.length)
      .map((names) => names[context.language]);
    this.start(now);
  }

  override act(playerId: string, action: GameAction, now: number): void | 'silent' {
    if (this.phase !== 'drawing') return;
    if (playerId === this.artistId) return this.draw(action);
    if (action.type !== 'word' || this.solved.has(playerId)) return;
    const { language } = this.context;
    const guess = answer(action.word, language);
    if (!guess) return;
    if (this.words[this.round]!.some((name) => answer(name, language) === guess)) {
      this.solved.add(playerId);
      this.register(playerId, now);
      this.settle(now);
    } else {
      const text = action.word.trim();
      this.misses = [{ playerId, text }, ...this.misses].slice(0, MISSES);
    }
  }

  override settle(now: number): void {
    if (this.phase !== 'drawing') return;
    const guessers = this.guessers.filter((id) => this.context.isActive(id));
    const isOver = guessers.length > 0 && guessers.every((id) => this.solved.has(id));
    // Sem quem desenhe, a rodada não anda.
    if (isOver || !this.context.isActive(this.artistId)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'drawing') {
      this.entries = this.grade();
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
      return;
    }
    do this.round++;
    while (this.round < this.order.length && !this.context.isActive(this.artistId));
    if (this.round < this.order.length) return this.start(now);
    this.round = this.order.length - 1;
    this.finished = true;
  }

  override view(viewer: string | null, now: number): DrawView {
    const [word] = this.words[this.round]! as [string];
    const isArtist = viewer === this.artistId;
    return {
      id: 'draw',
      phase: this.phase,
      participating: this.isPlaying(viewer),
      players: this.context.players,
      remainingMs: this.remaining(now),
      round: this.round + 1,
      rounds: this.order.length,
      artistId: this.artistId,
      word: isArtist || this.phase === 'reveal' ? word : null,
      blanks: word.replace(/[\p{L}\p{N}]/gu, '_'),
      strokes: isArtist || viewer === null || !this.context.hasScreen() ? this.strokes : [],
      solved: [...this.solved],
      misses: this.misses,
      entries: this.entries,
    };
  }

  private get artistId(): string {
    return this.order[this.round]!;
  }

  private get guessers(): string[] {
    return this.context.players.filter((id) => id !== this.artistId);
  }

  private start(now: number): void {
    this.phase = 'drawing';
    this.strokes = [];
    this.solved.clear();
    this.misses = [];
    this.entries = null;
    this.openAnswers(now);
    this.deadline = now + this.answerMs;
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
