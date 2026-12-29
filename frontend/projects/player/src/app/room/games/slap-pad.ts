import {
  ChangeDetectionStrategy,
  Component,
  afterRenderEffect,
  computed,
  inject,
  input,
} from '@angular/core';
import { I18n, PlayerChip, RoomSocket, SuitCardFace, rankName, AutoFocus } from '@muvuki/client';
import type { SlapView } from '@muvuki/shared';

@Component({
  selector: 'app-slap-pad',
  imports: [AutoFocus, PlayerChip, SuitCardFace],
  templateUrl: './slap-pad.html',
  styleUrl: './slap-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlapPad {
  readonly game = input.required<SlapView>();
  protected readonly i18n = inject(I18n);
  protected readonly rankName = rankName;
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly slapped = computed(() => this.game().slapped.includes(this.you()));
  protected readonly isMatch = computed(() => this.game().card.rank === this.game().count);
  private readonly step = computed(() => this.game().step);
  /** Quando a carta apareceu na tela, no relógio dos eventos do navegador. */
  private shownAt: number | null = null;

  constructor() {
    afterRenderEffect(() => {
      this.step();
      this.shownAt = null;
      requestAnimationFrame((time) => (this.shownAt = time));
    });
  }

  protected slap(event: Event): void {
    event.preventDefault();
    if (this.slapped() || this.shownAt === null) return;
    const reactionMs = Math.max(0, event.timeStamp - this.shownAt);
    this.socket.act({ type: 'tap', round: this.step(), reactionMs });
  }
}
