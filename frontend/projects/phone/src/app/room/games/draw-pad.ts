import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, Drawing, I18n, PlayerChip, RoomSocket, addStroke } from '@muvuki/client';
import { DRAW_COLORS, LIMITS, PAPER, type DrawView, type Stroke } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

/** De quanto em quanto o traço vai para a TV: menos que isso passaria do limite de mensagens. */
const SEND_MS = 180;
/** Movimentos menores que isto, no papel, não mudam o desenho. */
const MIN_STEP = 5;

@Component({
  selector: 'app-draw-pad',
  imports: [
    ButtonComponent,
    Countdown,
    Drawing,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
  ],
  templateUrl: './draw-pad.html',
  styleUrl: './draw-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawPad {
  readonly game = input.required<DrawView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isArtist = computed(() => this.game().artistId === this.you());
  protected readonly isSolved = computed(() => this.game().solved.includes(this.you()));
  protected readonly entry = computed(
    () => this.game().entries?.find((entry) => entry.playerId === this.you()) ?? null,
  );
  protected readonly colors = DRAW_COLORS;
  protected readonly color = signal(0);
  protected readonly wide = signal(false);
  protected readonly guess = signal('');
  /** O desenho daqui está sempre à frente do que voltou do servidor: só começa dele a cada rodada. */
  protected readonly strokes = linkedSignal<number, readonly Stroke[]>({
    source: () => this.game().round,
    computation: () => this.game().strokes,
  });
  private pointerId: number | null = null;
  private pending: number[] = [];
  private isNew = true;
  private last: readonly [number, number] = [0, 0];

  constructor() {
    const timer = setInterval(() => this.flush(), SEND_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected down(event: PointerEvent): void {
    // Só o primeiro dedo desenha. O traço anterior pode ter ficado sem fim, se a rodada acabou.
    if (!event.isPrimary || this.game().phase !== 'drawing') return;
    event.preventDefault();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    this.flush();
    this.pointerId = event.pointerId;
    this.isNew = true;
    this.add(event, true);
  }

  protected move(event: PointerEvent): void {
    if (event.pointerId === this.pointerId) this.add(event, false);
  }

  protected up(event: PointerEvent): void {
    if (event.pointerId !== this.pointerId) return;
    this.flush();
    this.pointerId = null;
  }

  protected undo(): void {
    this.flush();
    this.strokes.update((strokes) => strokes.slice(0, -1));
    this.socket.act({ type: 'stroke.undo' });
  }

  protected clear(): void {
    this.flush();
    this.strokes.set([]);
    this.socket.act({ type: 'stroke.clear' });
  }

  protected send(): void {
    const word = this.guess().trim();
    if (!word) return;
    this.socket.act({ type: 'word', word });
    this.guess.set('');
  }

  protected readonly wordLength = LIMITS.lieLength;

  private add(event: PointerEvent, isNew: boolean): void {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const scale = (value: number, size: number, max: number) =>
      Math.round(Math.min(1, Math.max(0, value / size)) * max);
    const x = scale(event.clientX - box.left, box.width, PAPER.width);
    const y = scale(event.clientY - box.top, box.height, PAPER.height);
    if (!isNew && Math.hypot(x - this.last[0], y - this.last[1]) < MIN_STEP) return;
    this.last = [x, y];
    this.pending.push(x, y);
    this.strokes.update((strokes) => addStroke(strokes, { isNew, stroke: this.strokeOf([x, y]) }));
    if (this.pending.length >= LIMITS.strokeNumbers) this.flush();
  }

  /** A cor não muda no meio de um traço: trocar exige levantar o dedo. */
  private strokeOf(points: readonly number[]): Stroke {
    return { color: this.color(), wide: this.wide(), points };
  }

  private flush(): void {
    if (!this.pending.length) return;
    const stroke = this.strokeOf(this.pending);
    this.socket.act({ type: 'stroke', round: this.game().round, isNew: this.isNew, stroke });
    this.pending = [];
    this.isNew = false;
  }
}
