import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, Drawing, I18n, PlayerChip } from '@muvuki/client';
import type { TelephoneView } from '@muvuki/shared';

@Component({
  selector: 'app-telephone-stage',
  imports: [Countdown, Drawing, PlayerChip],
  templateUrl: './telephone-stage.html',
  styleUrl: './telephone-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TelephoneStage {
  readonly game = input.required<TelephoneView>();
  protected readonly i18n = inject(I18n);
  /** O álbum cabe em uma ou duas linhas, com as páginas todas do mesmo tamanho. */
  protected readonly columns = computed(() => {
    const total = this.game().album?.total ?? 1;
    return total <= 3 ? total : Math.ceil(total / 2);
  });
}
