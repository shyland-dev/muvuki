import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  input,
} from '@angular/core';
import { ColorPads, Countdown, I18n, Ink, RoomSocket } from '@muvuki/client';
import { type SequenceView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-sequence-pad',
  imports: [ButtonComponent, ColorPads, Countdown, Ink],
  templateUrl: './sequence-pad.html',
  styleUrl: './sequence-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SequencePad {
  readonly game = input.required<SequenceView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly alive = computed(() => this.game().alive.includes(this.you()));
  protected readonly done = computed(() => this.game().done.includes(this.you()));
  private readonly round = computed(() => this.game().round);
  /** Esvazia a cada rodada. */
  protected readonly values = linkedSignal<number, readonly number[]>({
    source: this.round,
    computation: () => [],
  });

  protected undo(): void {
    this.values.update((values) => values.slice(0, -1));
  }

  /** Envia sozinho ao completar a sequência. */
  protected press(value: number): void {
    const values = [...this.values(), value];
    if (values.length > this.game().length) return;
    this.values.set(values);
    if (values.length === this.game().length) this.socket.act({ type: 'sequence', values });
  }
}
