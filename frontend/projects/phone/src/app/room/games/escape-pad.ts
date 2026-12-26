import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { ComboValue, Countdown, Glyph, I18n, Ink, RoomSocket } from '@muvuki/client';
import { ESCAPE_SIZES, type EscapeView } from '@muvuki/shared';

@Component({
  selector: 'app-escape-pad',
  imports: [ComboValue, Countdown, Glyph, Ink],
  templateUrl: './escape-pad.html',
  styleUrl: './escape-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EscapePad {
  readonly game = input.required<EscapeView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly size = computed(() => ESCAPE_SIZES[this.game().lock.kind]);
  /** O que já foi montado. Recomeça a cada cadeado. */
  protected readonly values = linkedSignal<number, readonly number[]>({
    source: () => this.game().step,
    computation: () => [],
  });
  protected readonly slots = computed(() =>
    Array.from({ length: this.size() }, (_, index) => this.values()[index]),
  );
  protected readonly isFull = computed(() => this.values().length === this.size());
  protected readonly keys = computed(() => {
    const { lock } = this.game();
    if (lock.kind === 'order') return lock.symbols.map((_, index) => index);
    if (lock.kind === 'doors') return lock.doors.map((_, index) => index);
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  });

  protected press(value: number): void {
    // Na porta, o último toque vale. Um símbolo não entra duas vezes.
    if (this.size() === 1) return this.values.set([value]);
    if (this.isFull() || (this.game().lock.kind === 'order' && this.values().includes(value)))
      return;
    this.values.update((values) => [...values, value]);
  }

  protected open(): void {
    this.socket.act({ type: 'combo', round: this.game().step, values: this.values() });
    this.values.set([]);
  }
}
