import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { CaveCard } from '@muvuki/shared';

/** O caminho da Caverna Maldita. O lado de cada carta é `--muvuki-cave-size`. */
@Component({
  selector: 'mv-cave-path',
  template: `
    @for (card of path(); track $index) {
      <span class="card" [class.trap]="card.kind === 'trap'" [class.doubled]="isDoubled(card)">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          @if (card.kind === 'gems') {
            <path d="M18 12h28l12 14-26 28L6 26z" fill="#35d3c0" />
            <path d="M18 12l14 14 14-14M6 26h52M32 26v28" class="edge" stroke="#0f5d66" />
          } @else {
            @switch (card.trap) {
              @case (0) {
                <path
                  d="M12 52c14 6 32 2 32-8S18 34 18 24 34 12 44 16"
                  class="line"
                  stroke="#7ddc4a"
                  stroke-width="8"
                />
                <circle cx="46" cy="16" r="7" fill="#7ddc4a" />
                <circle cx="48" cy="14" r="2" fill="#14210a" />
                <path d="M53 18l7 3" class="line" stroke="var(--muvuki-ink-0)" stroke-width="2.5" />
              }
              @case (1) {
                <path
                  d="M24 28L8 16M22 34H5M24 40L9 52M40 28l16-12M42 34h17M40 40l15 12"
                  class="line"
                  stroke="#b58cff"
                  stroke-width="4"
                />
                <circle cx="32" cy="38" r="13" fill="#b58cff" />
                <circle cx="32" cy="23" r="8" fill="#b58cff" />
                <circle cx="29" cy="22" r="2" fill="#ffffff" />
                <circle cx="35" cy="22" r="2" fill="#ffffff" />
              }
              @case (2) {
                <path
                  d="M32 4c4 12 18 18 18 34a18 18 0 0 1-36 0c0-10 8-12 10-20 6 4 9-6 8-14z"
                  fill="#ff7a2f"
                />
                <path
                  d="M32 30c3 7 9 9 9 17a9 9 0 0 1-18 0c0-7 6-9 9-17z"
                  fill="var(--muvuki-ink-3)"
                />
              }
              @case (3) {
                <path d="M6 50l10-18 14-4 8 22z" fill="#a89bb0" />
                <path d="M28 50l8-26 16 2 8 24z" fill="#857890" />
                <path d="M18 22l8-12 10 4-4 12z" fill="#c4b8cc" />
              }
              @case (4) {
                <path
                  d="M32 24c-6-10-20-12-28-8 6 4 6 12 6 18 6-2 10 2 12 8 4-4 7-2 10 6 3-8 6-10 10-6 2-6 6-10 12-8 0-6 0-14 6-18-8-4-22-2-28 8z"
                  fill="#8f7cff"
                />
                <circle cx="28" cy="30" r="2" fill="#ffffff" />
                <circle cx="36" cy="30" r="2" fill="#ffffff" />
              }
            }
          }
        </svg>
        @if (card.kind === 'gems') {
          <strong>{{ card.value }}</strong>
        }
      </span>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, var(--muvuki-cave-size));
      justify-content: center;
      row-gap: calc(var(--shy-responsive-unit) * 4);
      column-gap: calc(var(--shy-responsive-unit) * 4);
      width: 100%;
    }
    .card {
      position: relative;
      width: var(--muvuki-cave-size);
      height: var(--muvuki-cave-size);
      box-sizing: border-box;
      padding-top: calc(var(--shy-responsive-unit) * 2);
      padding-right: calc(var(--shy-responsive-unit) * 2);
      padding-bottom: calc(var(--shy-responsive-unit) * 2);
      padding-left: calc(var(--shy-responsive-unit) * 2);

      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);

      background-color: #17343c;
      animation-name: muvuki-pop;
      animation-duration: 350ms;
    }
    .trap {
      background-color: #3a1a2c;
    }
    .doubled {
      background-color: #a3163f;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .edge,
    .line {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .edge {
      stroke-width: 2;
      stroke-opacity: 0.35;
    }
    strong {
      position: absolute;
      top: 22%;
      right: 0;
      left: 0;
      color: #06272c;
      font-size: calc(var(--muvuki-cave-size) * 0.36);
      line-height: 1;
      text-align: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CavePath {
  readonly path = input.required<readonly CaveCard[]>();

  /** A armadilha que apareceu duas vezes. */
  protected isDoubled(card: CaveCard): boolean {
    return (
      card.kind === 'trap' &&
      this.path().filter((item) => item.kind === 'trap' && item.trap === card.trap).length > 1
    );
  }
}
