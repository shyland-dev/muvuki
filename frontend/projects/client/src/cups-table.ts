import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { mixCups, type CupsView } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

const FRAME_MS = 40;
/** O copo desce um pouco antes de as trocas começarem. */
const CLOSE_MS = 700;

/** Um copo virado, com a bolinha embaixo se `open`. A largura vem de quem usa. */
@Component({
  selector: 'mv-cup',
  template: `
    <svg viewBox="0 0 48 64">
      @if (open()) {
        <circle cx="24" cy="55" r="8" fill="#fdf8fc" />
      }
      <g [class.up]="open()">
        <path
          d="M15 14h18q2 0 2.400 2l6.300 41.500q.3 2.500-2.200 2.500H8.500q-2.500 0-2.200-2.500L12.600 16q.4-2 2.400-2z"
          fill="var(--muvuki-ink-3)"
        />
        <path
          d="M7.400 50h33.200l1.100 7.500q.3 2.500-2.200 2.500H8.500q-2.500 0-2.200-2.500z"
          fill="#e0a800"
        />
        <path d="M15 14h18q2 0 2.400 2l.45 3h-23.700l.45-3q.4-2 2.400-2z" fill="#ffe58a" />
      </g>
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }

    svg {
      display: block;
      width: 100%;
      overflow-x: visible;
      overflow-y: visible;
    }

    g {
      transition-property: transform;
      transition-duration: 300ms;
    }

    .up {
      transform: translateY(-22%);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cup {
  readonly open = input(false, { transform: booleanAttribute });
}

/** A mesa do Copo e Bolinha, com as trocas animadas. O tamanho vem de `--muvuki-cup-size`. */
@Component({
  selector: 'mv-cups-table',
  imports: [Cup],
  template: `
    @for (cup of places(); track $index) {
      <button
        type="button"
        class="cup keep-motion"
        [disabled]="!pickable()"
        [class.chosen]="game().yourChoice === cup.place && !isMixing()"
        [class.over]="cup.lane === 1"
        [class.under]="cup.lane === 2"
        [attr.aria-label]="i18n.text().cupsCup(cup.place + 1)"
        [attr.aria-pressed]="game().yourChoice === cup.place"
        [style.transform]="'translateX(' + cup.place * 100 + '%)'"
        [style.width.%]="100 / game().cups"
        [style.transition-duration.ms]="isMixing() ? game().stepMs * 0.85 : 0"
        (click)="pick.emit(cup.place)"
      >
        <mv-cup [open]="cup.place === openPlace()" />
      </button>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      width: 100%;
      height: calc(var(--muvuki-cup-size) * 1.9);
    }

    .cup {
      position: absolute;
      bottom: 0;
      padding-top: calc(var(--muvuki-cup-size) * 0.4);
      padding-right: 0;
      padding-bottom: calc(var(--muvuki-cup-size) * 0.1);
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: transparent;
      left: 0;
      transition-property: transform;
      transition-timing-function: ease-in-out;
      -webkit-tap-highlight-color: transparent;
    }

    mv-cup {
      width: var(--muvuki-cup-size);
      max-width: 90%;
      margin-right: auto;
      margin-left: auto;
      transition-property: transform;
      transition-duration: 120ms;
    }

    .chosen {
      background-color: rgba(255, 255, 255, 0.16);
    }

    .over {
      z-index: 2;
    }

    .over mv-cup {
      transform: translateY(8%) scale(1.08);
    }

    .under mv-cup {
      transform: translateY(-8%) scale(0.9);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CupsTable {
  readonly game = input.required<CupsView>();
  readonly pickable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly isMixing = computed(() => this.game().phase === 'mixing');
  private readonly socket = inject(RoomSocket);
  private readonly now = signal(performance.now());
  private readonly leftMs = computed(
    () => (this.game().remainingMs ?? 0) - Math.max(0, this.now() - this.socket.receivedAt()),
  );
  /** A troca que está acontecendo, a partir de zero. */
  private readonly step = computed(() => {
    const { phase, swaps, stepMs } = this.game();
    if (phase === 'showing') return -1;
    if (phase !== 'mixing') return swaps.length;
    const step = swaps.length - Math.ceil(this.leftMs() / stepMs);
    return Math.max(0, Math.min(swaps.length - 1, step));
  });
  protected readonly places = computed(() => {
    const { cups, swaps } = this.game();
    const spots = mixCups(cups, swaps.slice(0, this.step() + 1));
    const swap = this.isMixing() ? swaps[this.step()] : undefined;
    return spots.map((_, cup) => {
      const place = spots.indexOf(cup);
      return { place, lane: swap ? swap.indexOf(place) + 1 : 0 };
    });
  });
  protected readonly openPlace = computed(() => {
    const { phase, start, ball } = this.game();
    if (phase === 'showing') return this.leftMs() > CLOSE_MS ? start : null;
    return ball;
  });

  constructor() {
    const timer = setInterval(() => this.now.set(performance.now()), FRAME_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
