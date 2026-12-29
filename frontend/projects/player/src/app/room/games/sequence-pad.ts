import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  input,
  effect,
  untracked,
} from '@angular/core';
import { ColorPads, Countdown, I18n, Ink, RoomSocket } from '@muvuki/client';
import { type SequenceView } from '@muvuki/shared';

@Component({
  selector: 'app-sequence-pad',
  imports: [ColorPads, Countdown, Ink],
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

  constructor() {
    // Uma queda pode perder a sequência já completa: na volta, ela vai de novo.
    effect(() => {
      this.socket.connection();
      untracked(() => {
        const values = this.values();
        if (values.length && values.length === this.game().length && !this.done())
          this.socket.act({ type: 'sequence', values });
      });
    });
  }

  protected undo(): void {
    this.change(this.values().slice(0, -1));
  }

  /** Envia sozinho ao completar a sequência. */
  protected press(value: number): void {
    const values = [...this.values(), value];
    if (values.length > this.game().length) return;
    if (values.length < this.game().length) return this.change(values);
    this.values.set(values);
    this.socket.act({ type: 'sequence', values });
  }

  /** Avisa quantas já foram, para os outros acompanharem. */
  protected change(values: readonly number[]): void {
    this.values.set(values);
    this.socket.act({ type: 'choose', round: this.round(), option: values.length });
  }
}
