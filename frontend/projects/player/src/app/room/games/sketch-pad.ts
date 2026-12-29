import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ConfirmTap, Drawing, I18n, RoomSocket, addStroke, resetOn } from '@muvuki/client';
import { DRAW_COLORS, LIMITS, PAPER, type GameAction, type Stroke } from '@muvuki/shared';

/** De quanto em quanto o traço vai para o servidor: menos que isso passaria do limite de mensagens. */
const SEND_MS = 180;
/** Depois de uma queda, o que ficou na fila sai aos poucos, pelo mesmo motivo. */
const MAX_BATCH = 6;
/** Movimentos menores que isto, no papel, não mudam o desenho. */
const MIN_STEP = 5;

/** O papel de quem desenha, com as cores e as ferramentas. Manda o traço aos poucos. */
@Component({
  selector: 'app-sketch-pad',
  imports: [Drawing],
  templateUrl: './sketch-pad.html',
  styleUrl: './sketch-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SketchPad {
  /** Número a mandar em cada traço. Ao mudar, o papel recomeça de `saved`. */
  readonly round = input.required<number>();
  readonly saved = input.required<readonly Stroke[]>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly colors = DRAW_COLORS;
  protected readonly color = signal(0);
  protected readonly confirm = new ConfirmTap();
  protected readonly wide = signal(false);
  /** O desenho daqui está sempre à frente do que voltou do servidor. */
  readonly strokes = resetOn<readonly Stroke[]>(
    () => this.round(),
    () => this.saved(),
  );
  private pointerId: number | null = null;
  private pending: number[] = [];
  /** O que ainda não saiu, na ordem: sem conexão, o desenho espera a volta. */
  private readonly queue: GameAction[] = [];
  private isNew = true;
  private last: readonly [number, number] = [0, 0];

  constructor() {
    const timer = setInterval(() => this.flush(), SEND_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  /** Manda o que falta. */
  flush(): void {
    if (this.pending.length) {
      const stroke = this.strokeOf(this.pending);
      this.queue.push({ type: 'stroke', round: this.round(), isNew: this.isNew, stroke });
      this.pending = [];
      this.isNew = false;
    }
    this.drain();
  }

  private drain(): void {
    for (let sent = 0; sent < MAX_BATCH && this.queue.length; sent++) {
      if (!this.socket.act(this.queue[0]!)) return;
      this.queue.shift();
    }
  }

  protected down(event: PointerEvent): void {
    // Só o primeiro dedo desenha. O traço anterior pode ter ficado sem fim, se a rodada acabou.
    if (!event.isPrimary) return;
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
    this.queue.push({ type: 'stroke.undo' });
    this.drain();
  }

  protected clear(): void {
    if (this.strokes().length && !this.confirm.tap('clear')) return;
    this.flush();
    this.strokes.set([]);
    this.queue.push({ type: 'stroke.clear' });
    this.drain();
  }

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
}
