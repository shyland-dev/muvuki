import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { PenaltyResult } from '@muvuki/shared';

/** Larguras em % do gol, que tem 60 por 38. */
const KEEPER_WIDTH = 24;
const BALL_WIDTH = 11;
const BALL_HEIGHT = (BALL_WIDTH * 60) / 38;
/** `translate` conta em % da própria bola. */
const moveBall = (left: number, top: number) =>
  `translate(${(left / BALL_WIDTH) * 100}%, ${(top / BALL_HEIGHT) * 100}%)`;

/** O gol, com a bola e o goleiro. Com `mode`, cada canto é um botão: seis para o chute e três para o pulo. */
@Component({
  selector: 'mv-goal',
  template: `
    <svg viewBox="0 0 60 38" aria-hidden="true">
      <rect y="28" width="60" height="10" rx="2" fill="#2f8f4e" />
      <path d="M7 29V6H53V29" fill="#12301f" />
      <path
        d="M7 11H53M7 16H53M7 21H53M7 26H53M13 6V29M19 6V29M25 6V29M31 6V29M37 6V29M43 6V29M49 6V29"
        stroke="rgba(255, 255, 255, 0.28)"
        stroke-width="0.5"
      />
      <path
        d="M7 30V6H53V30"
        fill="none"
        stroke="#ffffff"
        stroke-width="2"
        stroke-linejoin="round"
      />
    </svg>
    <span class="keeper" [style.transform]="keeper().move" [style.color]="color()">
      <svg viewBox="0 0 20 24" [style.transform]="'rotate(' + keeper().tilt + 'deg)'">
        <path
          d="M5 10L1.500 3M15 10L18.500 3"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
        />
        <circle cx="2" cy="3" r="1.900" fill="#ffffff" />
        <circle cx="18" cy="3" r="1.900" fill="#ffffff" />
        <circle cx="10" cy="5" r="3.500" fill="var(--muvuki-ink-3)" />
        <rect x="5" y="8.500" width="10" height="9" rx="3" fill="currentColor" />
        <path
          d="M7.500 17V22M12.500 17V22"
          stroke="var(--muvuki-outline)"
          stroke-width="3"
          stroke-linecap="round"
        />
      </svg>
    </span>
    <svg
      class="ball"
      viewBox="0 0 10 10"
      [class.flying]="kick() !== null"
      [style.transform]="ball()"
      aria-hidden="true"
    >
      <circle
        cx="5"
        cy="5"
        r="4.700"
        fill="#ffffff"
        stroke="var(--muvuki-outline)"
        stroke-width="0.600"
      />
      <path d="M5 3L7 4.500L6.200 6.900H3.800L3 4.500Z" fill="var(--muvuki-outline)" />
    </svg>
    @if (mode(); as mode) {
      <div class="zones" [class.columns]="mode === 'dive'">
        @for (label of labels(); track $index) {
          <button
            type="button"
            [attr.aria-label]="label"
            [attr.aria-pressed]="picked() === $index"
            (click)="pick.emit($index)"
          ></button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      width: 100%;
    }
    svg {
      display: block;
      width: 100%;
    }
    .keeper {
      position: absolute;
      top: 27%;
      left: 0;
      width: 24%;
      margin-left: -12%;
      transition-property: transform;
      transition-duration: 450ms;
      transition-delay: 500ms;
      transition-timing-function: ease-out;
    }
    .keeper svg {
      transition-property: transform;
      transition-duration: 450ms;
      transition-delay: 500ms;
    }
    .ball {
      position: absolute;
      top: 0;
      left: 0;
      width: 11%;
      margin-top: -5.5%;
      margin-left: -5.5%;
    }
    .flying {
      transition-property: transform;
      transition-duration: 450ms;
      transition-delay: 500ms;
      transition-timing-function: ease-out;
    }
    /* Escolhendo, a resposta ao toque é na hora. */
    :host(.live) .keeper,
    :host(.live) .keeper svg,
    :host(.live) .ball {
      transition-duration: 200ms;
      transition-delay: 0ms;
    }
    .zones {
      display: grid;
      position: absolute;
      top: 16%;
      right: 12%;
      bottom: 24%;
      left: 12%;
      grid-template-columns: 1fr 1fr 1fr;
      grid-template-rows: 1fr 1fr;
    }
    .columns {
      grid-template-rows: 1fr;
    }
    button {
      border-top-width: calc(var(--shy-responsive-unit) * 0.5);
      border-right-width: calc(var(--shy-responsive-unit) * 0.5);
      border-bottom-width: calc(var(--shy-responsive-unit) * 0.5);
      border-left-width: calc(var(--shy-responsive-unit) * 0.5);
      border-top-style: dashed;
      border-right-style: dashed;
      border-bottom-style: dashed;
      border-left-style: dashed;
      border-top-color: rgba(255, 255, 255, 0.4);
      border-right-color: rgba(255, 255, 255, 0.4);
      border-bottom-color: rgba(255, 255, 255, 0.4);
      border-left-color: rgba(255, 255, 255, 0.4);
      background-color: transparent;
      cursor: pointer;
    }
    button[aria-pressed='true'] {
      background-color: rgba(255, 210, 63, 0.4);
    }
  `,
  host: { '[class.live]': '!!mode()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Goal {
  readonly kick = input<number | null>(null);
  readonly dive = input<number | null>(null);
  readonly result = input<PenaltyResult | null>(null);
  /** Cor da camisa do goleiro. */
  readonly color = input('#7c5cff');
  readonly mode = input<'kick' | 'dive' | null>(null);
  readonly labels = input<readonly string[]>([]);
  readonly pick = output<number>();
  protected readonly picked = computed(() => (this.mode() === 'kick' ? this.kick() : this.dive()));
  protected readonly keeper = computed(() => {
    const dive = this.dive() ?? 1;
    const left = [24, 50, 76][dive]!;
    return { move: `translateX(${(left / KEEPER_WIDTH) * 100}%)`, tilt: (dive - 1) * 38 };
  });
  protected readonly ball = computed(() => {
    const kick = this.kick();
    if (kick === null) return moveBall(50, 88);
    const left = [21, 50, 79][kick % 3]!;
    if (this.result() === 'missed') return moveBall(left, 3);
    if (this.result() === 'saved') return moveBall(left, 50);
    return moveBall(left, kick < 3 ? 27 : 66);
  });
}
