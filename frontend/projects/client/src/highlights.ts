import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { PlayerHighlights } from '@muvuki/shared';
import { I18n } from './i18n/i18n';

/** Por que o jogador fez esses pontos. A estrela marca aquilo em que ninguém foi melhor. */
@Component({
  selector: 'mv-highlights',
  template: `
    @for (item of items(); track item.kind) {
      <span class="item" [class.best]="item.best">
        @if (item.best) {
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6l-6.4 3.7 1.6-7.1L1.8 9.4 9 8.6z"
            /></svg
          >{{ ' ' }}
        }
        {{ item.text }}</span
      >
    }
  `,
  styles: `
    :host {
      display: block;
      color: var(--shy-color-text-muted);
      font-size: var(--muvuki-highlight-size, calc(var(--shy-responsive-unit) * 7.5));
      line-height: 1.3;
    }

    .item {
      display: inline-block;
      margin-right: calc(var(--shy-responsive-unit) * 5);
    }

    .best {
      color: var(--muvuki-accent-text);
    }

    svg {
      display: inline-block;
      width: calc(var(--shy-responsive-unit) * 7);
      height: calc(var(--shy-responsive-unit) * 7);
      vertical-align: middle;
      fill: currentColor;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Highlights {
  readonly playerId = input.required<string>();
  readonly from = input.required<readonly PlayerHighlights[]>();
  private readonly i18n = inject(I18n);
  protected readonly items = computed(() => {
    const own = this.from().find((entry) => entry.playerId === this.playerId())?.items ?? [];
    return own.map(({ kind, value, of, best }) => {
      const text = kind === 'averageTime' ? this.i18n.time(value) : this.i18n.number(value);
      return { kind, best, text: this.i18n.text().highlights[kind](text, value, of ?? 0) };
    });
  });
}
