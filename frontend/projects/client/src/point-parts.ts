import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { PlayerPoints } from '@muvuki/shared';
import { I18n } from './i18n/i18n';

/** A conta dos pontos de um jogador: "Casas +90 · Vitória +100". */
@Component({
  selector: 'mv-point-parts',
  template: `
    @for (part of parts(); track part.reason) {
      <span class="part"
        >{{ i18n.text().pointReasons[part.reason] }} <b>{{ i18n.signed(part.points) }}</b></span
      >
    }
  `,
  styles: `
    :host {
      display: block;
      color: var(--shy-color-text-muted);
      font-size: var(--muvuki-highlight-size, calc(var(--shy-responsive-unit) * 7));
      line-height: 1.3;
    }

    .part {
      display: inline-block;
      margin-right: calc(var(--shy-responsive-unit) * 5);
    }

    b {
      color: var(--shy-color-text);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PointParts {
  readonly playerId = input.required<string>();
  readonly from = input.required<readonly PlayerPoints[]>();
  protected readonly i18n = inject(I18n);
  protected readonly parts = computed(
    () => this.from().find((entry) => entry.playerId === this.playerId())?.parts ?? [],
  );
}
