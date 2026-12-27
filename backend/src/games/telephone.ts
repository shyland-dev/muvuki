import type { GameAction, Stroke, TelephoneView } from '@muvuki/shared';
import { Game, type GameContext } from './game.ts';

/** Para inventar a primeira frase. As etapas seguintes usam o tempo da regra. */
const WRITE_MS = 45_000;
/** Cada passo do álbum fica sozinho na tela por este tempo. */
const PAGE_MS = 4_500;
/** Com o álbum completo, para escolher o melhor passo. */
const LIKE_MS = 20_000;
const REVEAL_MS = 4_000;
const PER_LIKE = 50;
/** Limite de cada desenho: um álbum inteiro vai para as telas de uma vez. */
const MAX_NUMBERS = 3_000;

interface Page {
  readonly playerId: string;
  text: string | null;
  strokes: Stroke[];
}

/** Uma frase vira desenho, o desenho vira frase, e assim por diante. No fim, todos veem no que deu. */
export class TelephoneGame extends Game {
  private readonly order: readonly string[];
  /** Um por pessoa. Quem não entregou nada fica de fora do álbum. */
  private readonly albums: Page[][];
  private readonly steps: number;
  private step = 0;
  private phase: TelephoneView['phase'] = 'working';
  private readonly done = new Set<string>();
  private drafts = new Map<string, Page>();
  private album = 0;
  private shown = 1;
  private readonly likes = new Map<string, number>();

  constructor(context: GameContext, now: number) {
    super(context);
    this.order = this.shuffle(context.players);
    this.albums = this.order.map(() => []);
    this.steps = Math.min(this.rounds, this.order.length);
    this.open(now, WRITE_MS);
  }

  override act(playerId: string, action: GameAction, now: number): void | 'silent' {
    if (this.phase === 'album') return this.like(playerId, action, now);
    const draft = this.drafts.get(playerId);
    if (!draft || this.phase !== 'working' || this.done.has(playerId)) return;
    const isDrawing = this.taskOf(playerId) === 'draw';
    if (isDrawing && action.type !== 'seen') return this.draw(draft, action);
    if (isDrawing ? !draft.strokes.length : action.type !== 'lie') return;
    if (action.type === 'lie') draft.text = action.text;
    this.done.add(playerId);
    this.settle(now);
  }

  override settle(now: number): void {
    if (this.phase === 'working' && this.everyoneIn(this.done)) this.advance(now);
    if (this.phase === 'album' && this.isComplete && this.everyoneIn(this.likes)) this.advance(now);
  }

  override advance(now: number): void {
    if (this.phase === 'working') {
      for (const [playerId, draft] of this.drafts)
        if (draft.text || draft.strokes.length) this.albumOf(playerId).push(draft);
      this.step++;
      if (this.step < this.steps) return this.open(now, this.answerMs);
      this.phase = 'album';
      this.album = -1;
      return this.nextAlbum(now);
    }
    if (this.phase === 'album' && !this.isComplete) {
      this.shown++;
      this.deadline = now + (this.isComplete ? LIKE_MS : PAGE_MS);
      return;
    }
    if (this.phase === 'album') {
      for (const page of this.likes.values()) {
        const author = this.pages[page]!.playerId;
        this.award(author, PER_LIKE, 'votes');
        this.tally.add(author, 'liked', 1);
      }
      this.endRound();
      this.phase = 'reveal';
      this.deadline = now + REVEAL_MS;
      return;
    }
    this.phase = 'album';
    this.nextAlbum(now);
  }

  override view(viewer: string | null, now: number): TelephoneView {
    const participating = this.isPlaying(viewer);
    const isWorking = this.phase === 'working';
    // Com o painel, os desenhos do álbum ficam só nele.
    const seesDrawings = viewer === null || !this.context.hasScreen();
    const byPage = (index: number) =>
      [...this.likes].flatMap(([id, page]) => (page === index ? [id] : []));
    return {
      id: 'telephone',
      phase: this.phase,
      participating,
      players: this.context.players,
      remainingMs: this.remaining(now),
      step: this.step + 1,
      steps: this.steps,
      done: isWorking ? [...this.done] : [...this.likes.keys()],
      task: isWorking && participating ? this.taskView(viewer) : null,
      album: isWorking
        ? null
        : {
            index: this.album + 1,
            count: this.albums.length,
            total: this.pages.length,
            isComplete: this.isComplete,
            pages: this.pages.slice(0, this.shown).map(({ playerId, text, strokes }, index) => ({
              playerId,
              text,
              strokes: seesDrawings ? strokes : [],
              likes: this.phase === 'reveal' ? byPage(index) : [],
            })),
          },
      yourLike: participating ? (this.likes.get(viewer) ?? null) : null,
    };
  }

  private get pages(): readonly Page[] {
    return this.albums[this.album] ?? [];
  }

  private get isComplete(): boolean {
    return this.shown >= this.pages.length;
  }

  /** A cada etapa, cada pessoa recebe o álbum de quem está um lugar adiante: nunca o mesmo duas vezes. */
  private albumOf(playerId: string): Page[] {
    return this.albums[(this.order.indexOf(playerId) + this.step) % this.order.length]!;
  }

  /** Depende do último passo do álbum, porque alguém pode ter ficado sem entregar. */
  private taskOf(playerId: string): 'write' | 'draw' | 'describe' {
    const last = this.albumOf(playerId).at(-1);
    return !last ? 'write' : last.text ? 'draw' : 'describe';
  }

  private taskView(playerId: string): TelephoneView['task'] {
    const last = this.albumOf(playerId).at(-1);
    const kind = this.taskOf(playerId);
    const strokes = kind === 'draw' ? this.drafts.get(playerId)!.strokes : (last?.strokes ?? []);
    return { kind, text: last?.text ?? null, strokes };
  }

  private open(now: number, time: number): void {
    this.done.clear();
    this.drafts = new Map(
      this.order.map((playerId) => [playerId, { playerId, text: null, strokes: [] }]),
    );
    this.deadline = now + time;
  }

  private nextAlbum(now: number): void {
    do this.album++;
    while (this.album < this.albums.length && this.pages.length < 2);
    if (this.album >= this.albums.length) {
      this.album = this.albums.length - 1;
      this.finished = true;
      return;
    }
    this.likes.clear();
    this.shown = 1;
    this.deadline = now + PAGE_MS;
  }

  private like(playerId: string, action: GameAction, now: number): void {
    if (action.type !== 'choose' || action.round !== this.album + 1 || !this.isComplete) return;
    const page = this.pages[action.option];
    if (!page || page.playerId === playerId || !this.isPlaying(playerId)) return;
    this.likes.set(playerId, action.option);
    this.settle(now);
  }

  private draw(draft: Page, action: GameAction): 'silent' {
    if (action.type === 'stroke.undo') draft.strokes = draft.strokes.slice(0, -1);
    if (action.type === 'stroke.clear') draft.strokes = [];
    if (action.type !== 'stroke' || action.round !== this.step + 1) return 'silent';
    const { isNew, stroke } = action;
    const size = draft.strokes.reduce((sum, { points }) => sum + points.length, 0);
    if (size + stroke.points.length > MAX_NUMBERS) return 'silent';
    const last = draft.strokes.at(-1);
    draft.strokes =
      isNew || !last
        ? [...draft.strokes, stroke]
        : [...draft.strokes.slice(0, -1), { ...last, points: [...last.points, ...stroke.points] }];
    return 'silent';
  }
}
