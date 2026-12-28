import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, TaleCard } from '@muvuki/client';
import type { TaleView } from '@muvuki/shared';

@Component({
  selector: 'app-tales-stage',
  imports: [Countdown, PlayerChip, TaleCard],
  templateUrl: './tales-stage.html',
  styleUrl: './tales-stage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TalesStage {
  readonly game = input.required<TaleView>();
  protected readonly i18n = inject(I18n);
  protected readonly others = computed(() =>
    this.game().players.filter((id) => id !== this.game().tellerId),
  );
  /** Até seis cartas em uma fileira. Acima disso, duas. */
  protected readonly columns = computed(() => {
    const count = this.game().table.length;
    return count > 6 ? Math.ceil(count / 2) : count;
  });
  protected readonly verdict = computed(() => {
    const t = this.i18n.text();
    const verdict = this.game().result?.verdict;
    return verdict && { some: t.taleSome, all: t.taleAll, none: t.taleNone }[verdict];
  });
}
