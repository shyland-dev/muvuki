import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  BombIcon,
  ColorPads,
  Countdown,
  Glyph,
  I18n,
  Ink,
  PlayerChip,
  RoomSocket,
} from '@muvuki/client';
import type { DefuseView } from '@muvuki/shared';

@Component({
  selector: 'app-defuse-pad',
  imports: [BombIcon, ColorPads, Countdown, Glyph, Ink, PlayerChip],
  templateUrl: './defuse-pad.html',
  styleUrl: './defuse-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DefusePad {
  readonly game = input.required<DefuseView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly isOperator = computed(
    () => this.game().operatorId === this.socket.room()?.you,
  );
  /** Quantos botões numerados: os seis números ou os quatro fios. */
  protected readonly numbers = computed(() =>
    Array.from({ length: this.game().current.kind === 'code' ? 6 : 4 }, (_, index) => index),
  );
  protected readonly pages = computed(() =>
    (['symbols', 'codes', 'wires'] as const)
      .map((page) => ({ page, rows: this.game().manual.filter((row) => row.page === page) }))
      .filter(({ rows }) => rows.length),
  );

  protected press(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }
}
