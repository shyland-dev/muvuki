import {
  ChangeDetectionStrategy,
  Component,
  afterRenderEffect,
  computed,
  inject,
  input,
} from '@angular/core';
import { I18n, PlayerChip, RoomSocket } from '@muvuki/client';
import type { ReflexView } from '@muvuki/shared';

@Component({
  selector: 'app-reflex-pad',
  imports: [PlayerChip],
  templateUrl: './reflex-pad.html',
  styleUrl: './reflex-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReflexPad {
  readonly game = input.required<ReflexView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly phase = computed(() => this.game().phase);
  protected readonly tapped = computed(() => this.game().tapped.includes(this.you()));
  protected readonly entry = computed(
    () => this.game().result?.find((entry) => entry.playerId === this.you()) ?? null,
  );
  /** Quando a cor apareceu na tela, no relógio dos eventos do navegador. */
  private shownAt: number | null = null;

  constructor() {
    afterRenderEffect(() => {
      this.shownAt = null;
      if (this.phase() === 'go') requestAnimationFrame((time) => (this.shownAt = time));
    });
  }

  protected tap(event: Event): void {
    if (this.tapped() || this.phase() === 'reveal') return;
    const reactionMs =
      this.phase() === 'go' && this.shownAt !== null
        ? Math.max(0, event.timeStamp - this.shownAt)
        : null;
    this.socket.act({ type: 'tap', round: this.game().round, reactionMs });
  }
}
