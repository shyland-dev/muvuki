import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChildren,
} from '@angular/core';
import { GOLF, type GolfView } from '@muvuki/shared';
import { RoomSocket } from './room-socket';

export interface GolfAim {
  /** Em graus, com 0 para a direita e 90 para baixo. */
  readonly angle: number;
  readonly power: number;
}

const percent = (x: number, y: number) =>
  `translate(${(x / GOLF.width) * 100}%, ${(y / GOLF.height) * 100}%)`;

/** Campo do Minigolfe, na largura de quem o usa. Com `aim`, mostra a mira de quem está no aparelho. */
@Component({
  selector: 'mv-golf-course',
  template: `
    @let course = game().course;
    <svg [attr.viewBox]="'0 0 ' + size.width + ' ' + size.height" aria-hidden="true">
      <rect width="100%" height="100%" fill="#2f9e5b" />
      <path [attr.d]="stripes" fill="#2a9254" />
      @for (rect of course.sand; track $index) {
        <rect
          [attr.x]="rect[0]"
          [attr.y]="rect[1]"
          [attr.width]="rect[2]"
          [attr.height]="rect[3]"
          rx="5"
          fill="#ecd08a"
        />
      }
      @for (rect of course.water; track $index) {
        <rect
          [attr.x]="rect[0]"
          [attr.y]="rect[1]"
          [attr.width]="rect[2]"
          [attr.height]="rect[3]"
          class="water"
          rx="4"
          fill="#3d9be9"
          stroke="#d8f0ff"
          stroke-width="0.8"
        />
      }
      <circle
        [attr.cx]="course.hole[0]"
        [attr.cy]="course.hole[1]"
        [attr.r]="size.hole"
        fill="#10241a"
      />
      @for (rect of course.walls; track $index) {
        <rect
          [attr.x]="rect[0]"
          [attr.y]="rect[1]"
          [attr.width]="rect[2]"
          [attr.height]="rect[3]"
          rx="1.500"
          fill="var(--muvuki-wood)"
          stroke="var(--muvuki-wood-dark)"
          stroke-width="0.8"
        />
      }
      @for (bumper of course.bumpers; track $index) {
        <circle
          [attr.cx]="bumper[0]"
          [attr.cy]="bumper[1]"
          [attr.r]="bumper[2]"
          fill="#ff4f9a"
          stroke="#ffffff"
          stroke-width="1.400"
        />
      }
      @if (line(); as line) {
        <path
          [attr.d]="line"
          stroke="#ffffff"
          stroke-width="1.500"
          stroke-linecap="round"
          stroke-dasharray="0.1 3.200"
          fill="none"
        />
      }
      <path class="flag" [attr.d]="flag()" fill="var(--muvuki-ink-3)" />
      <path [attr.d]="pole()" stroke="#ffffff" stroke-width="0.9" />
    </svg>
    @for (ball of game().balls; track ball.playerId) {
      <span
        #track
        class="track"
        [class.own]="ball.playerId === you()"
        [class.gone]="ball.isIn && game().phase !== 'rolling'"
        [style.transform]="place(ball.x, ball.y)"
      >
        <i [style.background-color]="socket.colorOf(ball.playerId)"></i>
      </span>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      box-sizing: border-box;
      width: 100%;
      overflow-x: hidden;
      overflow-y: hidden;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 4);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 4);
      box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 2.5) var(--muvuki-wood);
    }

    svg {
      display: block;
      width: 100%;
    }

    /* Do tamanho do campo: assim a porcentagem do deslocamento é a posição no campo. */
    .track {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    i {
      display: block;
      box-sizing: border-box;
      width: 2.75%;
      height: 4.9%;
      border-top-width: calc(var(--shy-responsive-unit) * 0.8);
      border-right-width: calc(var(--shy-responsive-unit) * 0.8);
      border-bottom-width: calc(var(--shy-responsive-unit) * 0.8);
      border-left-width: calc(var(--shy-responsive-unit) * 0.8);
      border-top-style: solid;
      border-right-style: solid;
      border-bottom-style: solid;
      border-left-style: solid;
      border-top-color: #ffffff;
      border-right-color: #ffffff;
      border-bottom-color: #ffffff;
      border-left-color: #ffffff;
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
      transform: translate(-50%, -50%);
    }

    .own {
      z-index: 1;
    }

    .own i {
      box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 1.2) var(--muvuki-outline);
    }

    .gone {
      opacity: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GolfCourseView {
  readonly game = input.required<GolfView>();
  readonly aim = input<GolfAim | null>(null);
  protected readonly socket = inject(RoomSocket);
  protected readonly size = GOLF;
  protected readonly place = percent;
  protected readonly stripes = [1, 3, 5, 7].map((index) => `M${index * 20} 0h20v90h-20z`).join('');
  protected readonly you = computed(() => this.socket.room()?.you ?? null);
  private readonly tracks = viewChildren<ElementRef<HTMLElement>>('track');
  protected readonly pole = computed(() => {
    const [x, y] = this.game().course.hole;
    return `M${x} ${y}v-13`;
  });
  protected readonly flag = computed(() => {
    const [x, y] = this.game().course.hole;
    return `M${x} ${y - 13}l8 2.500-8 2.500z`;
  });
  protected readonly line = computed(() => {
    const aim = this.aim();
    const ball = this.game().balls.find(({ playerId }) => playerId === this.you());
    if (!aim || !ball) return null;
    const angle = (aim.angle * Math.PI) / 180;
    const length = 8 + aim.power * 50;
    return `M${ball.x} ${ball.y}l${Math.cos(angle) * length} ${Math.sin(angle) * length}`;
  });
  private readonly key = computed(() => `${this.game().round}-${this.game().step}`);

  constructor() {
    // O navegador anima sozinho, sem JavaScript por quadro: leve até em TV antiga.
    effect((onCleanup) => {
      this.key();
      const tracks = this.tracks();
      const { phase, balls } = untracked(this.game);
      if (phase !== 'rolling') return;
      const running = balls.flatMap(({ path, isIn }, index) => {
        const element = tracks[index]?.nativeElement;
        if (!element || path.length < 4) return [];
        const frames: Keyframe[] = [];
        for (let at = 0; at < path.length; at += 2)
          frames.push({ transform: percent(path[at]!, path[at + 1]!), opacity: 1 });
        if (isIn) frames.push({ ...frames[frames.length - 1]!, opacity: 0 });
        const duration = (frames.length - 1) * GOLF.sampleMs;
        return [element.animate(frames, { duration, fill: 'forwards' })];
      });
      onCleanup(() => running.forEach((animation) => animation.cancel()));
    });
  }
}
