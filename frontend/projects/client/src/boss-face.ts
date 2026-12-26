import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const BODIES = ['var(--shy-neutral-600)', 'var(--shy-primary-800)', 'var(--shy-primary-600)'];

/** O robô gigante do Chefão. O lado é `--muvuki-boss-size`; cada chefão tem a sua cor. */
@Component({
  selector: 'mv-boss',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M20 14L14 4M44 14L50 4"
        stroke="var(--shy-neutral-400)"
        stroke-width="3"
        stroke-linecap="round"
      />
      <circle cx="14" cy="4" r="3" [attr.fill]="eyes()" />
      <circle cx="50" cy="4" r="3" [attr.fill]="eyes()" />
      <rect x="3" y="28" width="58" height="16" rx="5" fill="var(--shy-neutral-500)" />
      <rect x="9" y="12" width="46" height="49" rx="9" [attr.fill]="body()" />
      <path d="M15 21l13 6v7H15zM49 21l-13 6v7h13z" fill="var(--shy-neutral-950)" />
      <circle cx="23" cy="30" r="3" [attr.fill]="eyes()" />
      <circle cx="41" cy="30" r="3" [attr.fill]="eyes()" />
      <rect x="17" y="42" width="30" height="12" rx="3" fill="var(--shy-neutral-950)" />
      @if (beaten()) {
        <path
          d="M20 51q12-9 24 0"
          fill="none"
          stroke="var(--shy-neutral-300)"
          stroke-width="3"
          stroke-linecap="round"
        />
      } @else {
        <path
          d="M19 48l4-4 4 7 5-7 5 7 4-7 4 4"
          fill="none"
          stroke="white"
          stroke-width="2.5"
          stroke-linejoin="round"
        />
      }
    </svg>
  `,
  styles: `
    svg {
      display: block;
      width: var(--muvuki-boss-size);
      height: var(--muvuki-boss-size);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BossFace {
  readonly round = input(1);
  /** Cor do ataque, que aparece nos olhos. */
  readonly attack = input<number | null>(null);
  readonly beaten = input(false);
  protected readonly body = computed(() => BODIES[(this.round() - 1) % BODIES.length]);
  protected readonly eyes = computed(() => {
    if (this.beaten()) return 'var(--shy-neutral-500)';
    return `var(--muvuki-ink-${this.attack() ?? 0})`;
  });
}
