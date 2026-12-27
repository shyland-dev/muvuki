import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Countdown, Glyph, HandIcon, I18n, PlayerChip } from '@muvuki/client';
import { type RpsView } from '@muvuki/shared';

@Component({
  selector: 'app-rps-stage',
  imports: [Countdown, Glyph, HandIcon, PlayerChip],
  templateUrl: './rps-stage.html',
  styleUrl: './rps-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpsStage {
  readonly game = input.required<RpsView>();
  protected readonly i18n = inject(I18n);
  protected readonly seats = [0, 1] as const;

  protected fans(playerId: string): readonly string[] {
    return this.game().crews.find((crew) => crew.playerId === playerId)?.fans ?? [];
  }
}
