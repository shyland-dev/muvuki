import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { STATUE_SPEED, type StatueView } from '@muvuki/shared';
import { PlayerChip } from './player-chip';
import { RoomSocket } from './room-socket';

const FRAME_MS = 100;

/** A boneca da Batatinha Frita: de costas ou olhando. A largura vem de quem usa. */
@Component({
  selector: 'mv-doll',
  template: `
    <svg viewBox="0 0 64 64">
      <path d="M14 62c0-16 8-22 18-22s18 6 18 22z" fill="#ff8a3d" />
      <circle cx="12" cy="24" r="6" fill="#4a2a14" />
      <circle cx="52" cy="24" r="6" fill="#4a2a14" />
      <circle cx="32" cy="24" r="18" fill="#4a2a14" />
      @if (watching()) {
        <circle cx="32" cy="28" r="13" fill="#ffd9b0" />
        <path d="M18 22c5-9 23-9 28 0-7-2-21-2-28 0z" fill="#4a2a14" />
        <circle cx="26.500" cy="28" r="3" fill="#ff2d55" />
        <circle cx="37.500" cy="28" r="3" fill="#ff2d55" />
        <path d="M28 35h8" stroke="#4a2a14" stroke-width="2" stroke-linecap="round" />
      } @else {
        <path d="M32 8v32" stroke="#2e180a" stroke-width="2" stroke-linecap="round" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }

    svg {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Doll {
  readonly watching = input(false, { transform: booleanAttribute });
}

/** A pista, com uma raia por pessoa e a boneca na chegada. */
@Component({
  selector: 'mv-statue-track',
  imports: [Doll, PlayerChip],
  template: `
    <div class="lanes">
      @for (runner of runners(); track runner.playerId) {
        <div class="lane">
          <div class="way">
            <div
              class="runner"
              [class.caught]="runner.caught"
              [style.transform]="'translateX(' + (runner.at - 100) + '%)'"
            >
              <mv-player mini [playerId]="runner.playerId" />
            </div>
          </div>
        </div>
      }
    </div>
    <mv-doll [watching]="phase() === 'red' || phase() === 'turning'" [class]="phase()" />
  `,
  styles: `
    :host {
      --muvuki-avatar-size: calc(var(--muvuki-lane-height) * 0.72);

      display: grid;
      grid-template-columns: minmax(0, 1fr) var(--muvuki-doll-size);
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 4);
      width: 100%;
    }

    .lanes {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 1);
    }

    .lane {
      box-sizing: border-box;
      height: var(--muvuki-lane-height);
      padding-right: calc(var(--muvuki-lane-height) * 1.1);
      border-right-width: calc(var(--shy-responsive-unit) * 1.5);
      border-right-style: solid;
      border-right-color: var(--muvuki-accent-400);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 3);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 3);
      background-color: rgba(255, 255, 255, 0.07);
    }

    .way {
      position: relative;
      height: 100%;
    }

    /* Na ponta direita da raia, que desliza vinda da esquerda: pela direita, a página ganharia rolagem. */
    mv-player {
      position: absolute;
      left: 100%;
      top: 0;
      bottom: 0;
      display: grid;
      /* No fim da pista não sobra largura, e o avatar encolheria. */
      width: var(--muvuki-avatar-size);
      align-items: center;
    }

    .runner {
      height: 100%;
      transition-property: transform;
      transition-duration: 110ms;
      transition-timing-function: linear;
    }

    .caught {
      transition-duration: 500ms;
      transition-timing-function: ease-in;
    }

    .turning {
      animation-name: muvuki-pulse;
      animation-duration: 400ms;
      animation-iteration-count: 4;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatueTrack {
  readonly game = input.required<StatueView>();
  protected readonly phase = computed(() => this.game().phase);
  private readonly socket = inject(RoomSocket);
  private readonly now = signal(performance.now());
  /** Entre dois estados, cada aparelho calcula onde está quem corre. */
  protected readonly runners = computed(() => {
    const isMoving = this.phase() === 'green' || this.phase() === 'turning';
    const elapsed = isMoving ? Math.max(0, this.now() - this.socket.receivedAt()) : 0;
    return this.game().runners.map((runner) => ({
      ...runner,
      at: Math.min(100, runner.progress + (runner.running ? elapsed * STATUE_SPEED : 0)),
    }));
  });

  constructor() {
    const timer = setInterval(() => this.now.set(performance.now()), FRAME_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
