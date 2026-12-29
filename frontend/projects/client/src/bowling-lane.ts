import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { BOWLING, BOWLING_PINS, type BowlingBall } from '@muvuki/shared';
import { onFrames } from './on-frames';

/** As marcas do placar: X no strike, / no spare e - na bola que não derrubou nada. */
export function bowlingMarks(frame: readonly number[]): string {
  const [first, second] = frame;
  const mark = (pins: number) => (pins ? String(pins) : '-');
  if (first === undefined) return '';
  if (first === 10) return 'X';
  if (second === undefined) return mark(first);
  return `${mark(first)} ${first + second === 10 ? '/' : mark(second)}`;
}

/** Quanto a bola leva até o fundo da pista. */
export const ROLL_MS = 1_000;
const START = 112;
const HEAD = 46;

/** A pista de quem joga, com a mira e a última bola rolando até os pinos. */
@Component({
  selector: 'mv-bowling-lane',
  template: `
    <svg viewBox="-30 0 60 124" aria-hidden="true">
      <rect x="-30" width="60" height="124" rx="4" fill="var(--muvuki-frame)" />
      <rect x="-28" y="2" width="56" height="120" rx="2.5" fill="var(--muvuki-cell)" />
      <rect [attr.x]="-edge" y="2" [attr.width]="edge * 2" height="120" rx="1.5" fill="#e2b679" />
      <path d="M-14 4V120M-7 4V120M0 4V120M7 4V120M14 4V120" stroke="#c9995a" stroke-width="0.5" />
      <path
        d="M-14 82L-12.500 78L-11 82ZM-1.500 76L0 72L1.500 76ZM11 82L12.500 78L14 82Z"
        fill="var(--muvuki-wood)"
      />
      <path [attr.d]="'M' + -edge + ' 104H' + edge" stroke="var(--muvuki-wood)" stroke-width="1" />
      @if (aim(); as aim) {
        <path
          [attr.d]="'M' + aim.from + ' ' + start + 'L' + (aim.to ?? aim.from) + ' ' + head"
          stroke="var(--muvuki-outline)"
          stroke-width="1.6"
          stroke-dasharray="4 3"
          [attr.stroke-opacity]="aim.to === null ? 0.25 : 1"
        />
        <circle
          [attr.cx]="aim.from"
          [attr.cy]="start"
          r="5"
          [attr.fill]="color()"
          stroke="var(--muvuki-outline)"
          stroke-width="0.8"
        />
      }
      @for (pin of pins(); track pin.index) {
        <circle
          [attr.cx]="pin.x"
          [attr.cy]="pin.y"
          r="2.8"
          [attr.fill]="pin.isUp ? '#ffffff' : 'none'"
          [attr.stroke]="pin.isUp ? 'var(--muvuki-outline)' : '#b98a4e'"
          stroke-width="0.8"
        />
        @if (pin.isUp) {
          <circle [attr.cx]="pin.x" [attr.cy]="pin.y" r="1.2" fill="var(--muvuki-danger)" />
        }
      }
      @if (place(); as place) {
        <circle
          [attr.cx]="place.x"
          [attr.cy]="place.y"
          r="5"
          [attr.fill]="color()"
          stroke="var(--muvuki-outline)"
          stroke-width="0.8"
        />
        <circle
          [attr.cx]="place.x - 1.5"
          [attr.cy]="place.y - 1.5"
          r="0.8"
          fill="var(--muvuki-outline)"
        />
        <circle
          [attr.cx]="place.x + 1"
          [attr.cy]="place.y - 2"
          r="0.8"
          fill="var(--muvuki-outline)"
        />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      user-select: none;
      -webkit-user-select: none;
    }
    svg {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BowlingLane {
  readonly balls = input.required<readonly BowlingBall[]>();
  readonly color = input('var(--shy-primary-400)');
  /** Onde a bola sai e, com o lado travado, para onde vai. */
  readonly aim = input<{ readonly from: number; readonly to: number | null } | null>(null);
  protected readonly edge = BOWLING.edge;
  protected readonly start = START;
  protected readonly head = HEAD;
  /** De 0 a 1 enquanto a bola rola. */
  private readonly progress = signal(1);
  private readonly count = computed(() => this.balls().length);
  protected readonly pins = computed(() => {
    const landed = this.progress() < 0.65 ? this.balls().slice(0, -1) : this.balls();
    const fallen = landed.flatMap((ball) => ball.fallen);
    return BOWLING_PINS.map(([x, y], index) => ({
      index,
      x,
      y: HEAD - y,
      isUp: !fallen.includes(index),
    }));
  });
  protected readonly place = computed(() => {
    const ball = this.balls().at(-1);
    const progress = this.progress();
    if (!ball || progress >= 1) return null;
    const y = START - progress * START;
    const way = (START - y) / (START - HEAD);
    // Fora da pista, a bola segue pela canaleta.
    const x = ball.from + (ball.to - ball.from) * way;
    return { y, x: Math.max(-24, Math.min(24, x)) };
  });

  constructor() {
    effect((onCleanup) => {
      if (!this.count()) return;
      const began = performance.now();
      // Já neste quadro: senão os pinos caem por um instante antes de a bola sair.
      this.progress.set(0);
      const stop = onFrames((now) => {
        const progress = Math.min(1, (now - began) / ROLL_MS);
        this.progress.set(progress);
        if (progress === 1) stop();
      });
      onCleanup(stop);
    });
  }
}
