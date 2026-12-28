import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  computed,
  viewChild,
} from '@angular/core';
import { EffectsMode, GameIcon, RoomSocket } from '@muvuki/client';
import { GAMES } from '@muvuki/shared';

/** Pequeno de propósito: as manchas são suaves, e quem amplia para a tela toda é a placa de vídeo. */
const WIDTH = 320;
const HEIGHT = 180;
/** Em uma tela tão pequena, desenhar custa pouco: 25 quadros por segundo bastam para o movimento parecer contínuo. */
const FRAME_MS = 40;
/** Símbolos que passeiam no fundo: o do jogo atual ou, fora dele, um punhado de jogos. */
const FLOATERS = 7;

interface Light {
  readonly color: string;
  readonly alpha: number;
  readonly radius: number;
  /** Centro e alcance do passeio, em fração da tela. */
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  /** Duração de uma volta em cada eixo, em segundos. São diferentes: o desenho não se repete. */
  readonly tx: number;
  readonly ty: number;
}

const PINK = '247, 43, 137';
const BLUE = '90, 169, 255';
const PURPLE = '124, 70, 255';
const TEAL = '53, 208, 186';
const LIME = '198, 245, 54';
const LILAC = '177, 140, 255';

const GLOWS: readonly Light[] = [
  { color: PINK, alpha: 0.42, radius: 95, x: 0.2, y: 0.1, dx: 0.18, dy: 0.14, tx: 31, ty: 23 },
  { color: BLUE, alpha: 0.34, radius: 90, x: 0.6, y: 0.18, dx: 0.2, dy: 0.16, tx: 37, ty: 27 },
  { color: PURPLE, alpha: 0.4, radius: 100, x: 0.28, y: 0.78, dx: 0.2, dy: 0.14, tx: 29, ty: 34 },
  { color: TEAL, alpha: 0.2, radius: 85, x: 0.45, y: 0.45, dx: 0.24, dy: 0.2, tx: 41, ty: 26 },
  { color: PINK, alpha: 0.3, radius: 80, x: 0.75, y: 0.85, dx: 0.18, dy: 0.12, tx: 35, ty: 22 },
  { color: LIME, alpha: 0.12, radius: 75, x: 0.95, y: 0.5, dx: 0.1, dy: 0.3, tx: 43, ty: 36 },
];

const SPARKS: readonly Light[] = Array.from({ length: 22 }, (_, index) => ({
  color: [LILAC, PINK, LILAC, LIME, TEAL][index % 5]!,
  alpha: 0.2 + (index % 3) * 0.05,
  radius: 6 + ((index * 5) % 9),
  x: (index * 0.382) % 1,
  y: (index * 0.618) % 1,
  dx: 0.05 + (index % 4) * 0.02,
  dy: 0,
  tx: 13 + index * 2,
  /** Tempo de subir a tela inteira. */
  ty: 16 + ((index * 7) % 15),
}));

/** Uma mancha pronta: desenhar a imagem custa bem menos que calcular o degradê a cada quadro. */
function buildSprite({ color, alpha, radius }: Light, core: number): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = radius * 2;
  const context = sprite.getContext('2d')!;
  const gradient = context.createRadialGradient(radius, radius, 0, radius, radius, radius);
  gradient.addColorStop(0, `rgba(${color}, ${alpha})`);
  gradient.addColorStop(core, `rgba(${color}, ${alpha * 0.55})`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, radius * 2, radius * 2);
  return sprite;
}

/**
 * Fundo animado do painel. Fica entre a página e o vídeo preto do `KeepAwake`, e é transparente: coberto por algo
 * opaco, o vídeo poderia deixar de contar como vídeo na tela.
 */
@Component({
  selector: 'app-backdrop',
  imports: [GameIcon],
  template: `
    <canvas #canvas [width]="width" [height]="height"></canvas>
    @if (!effects.isLight()) {
      <div class="floaters">
        @for (game of floaters(); track $index) {
          <span><mv-game-icon [game]="game" /></span>
        }
      </div>
    }
  `,
  styles: `
    canvas {
      position: fixed;
      top: 0;
      left: 0;
      z-index: -1;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    .floaters {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: -1;
      overflow-x: hidden;
      overflow-y: hidden;
      opacity: 0.13;
      pointer-events: none;
    }

    /* A demora negativa espalha os símbolos pela tela desde o começo. */
    span {
      position: absolute;
      top: 100%;
      animation-name: float-up;
      animation-timing-function: linear;
      animation-iteration-count: infinite;
    }

    span:nth-child(1) {
      --muvuki-icon-size: calc(var(--shy-responsive-unit) * 34);

      left: 4%;
      animation-duration: 34s;
      animation-delay: 0s;
    }
    span:nth-child(2) {
      --muvuki-icon-size: calc(var(--shy-responsive-unit) * 24);

      left: 18%;
      animation-duration: 43s;
      animation-delay: -21s;
    }
    span:nth-child(3) {
      --muvuki-icon-size: calc(var(--shy-responsive-unit) * 40);

      left: 33%;
      animation-duration: 38s;
      animation-delay: -9s;
    }
    span:nth-child(4) {
      --muvuki-icon-size: calc(var(--shy-responsive-unit) * 28);

      left: 50%;
      animation-duration: 47s;
      animation-delay: -30s;
    }
    span:nth-child(5) {
      --muvuki-icon-size: calc(var(--shy-responsive-unit) * 36);

      left: 64%;
      animation-duration: 36s;
      animation-delay: -15s;
    }
    span:nth-child(6) {
      --muvuki-icon-size: calc(var(--shy-responsive-unit) * 22);

      left: 78%;
      animation-duration: 41s;
      animation-delay: -26s;
    }
    span:nth-child(7) {
      --muvuki-icon-size: calc(var(--shy-responsive-unit) * 32);

      left: 90%;
      animation-duration: 45s;
      animation-delay: -5s;
    }

    @keyframes float-up {
      from {
        transform: translateY(0) rotate(-20deg);
      }
      50% {
        transform: translateY(calc(var(--shy-dynamic-height-unit) * -65)) rotate(25deg);
      }
      to {
        transform: translateY(calc(var(--shy-dynamic-height-unit) * -130)) rotate(-20deg);
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Backdrop {
  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  protected readonly effects = inject(EffectsMode);
  private readonly socket = inject(RoomSocket);
  private readonly mix = Array.from(
    { length: FLOATERS },
    () => GAMES[Math.floor(Math.random() * GAMES.length)]!.id,
  );
  private readonly current = computed(() => this.socket.room()?.selectedGame ?? null);
  protected readonly floaters = computed(() => {
    const game = this.current();
    return game ? this.mix.map(() => game) : this.mix;
  });
  private readonly sprites = [
    ...GLOWS.map((light) => ({ light, image: buildSprite(light, 0.4) })),
    ...SPARKS.map((light) => ({ light, image: buildSprite(light, 0.7) })),
  ];
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    afterNextRender(() => this.draw());
    effect(() => {
      clearTimeout(this.timer);
      if (!this.effects.isLight()) this.schedule();
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  private schedule(): void {
    this.timer = setTimeout(() => {
      if (document.visibilityState === 'visible') this.draw();
      this.schedule();
    }, FRAME_MS);
  }

  private draw(): void {
    const context = this.canvas().nativeElement.getContext('2d')!;
    const seconds = performance.now() / 1000;
    const wave = (period: number, phase: number) =>
      Math.sin((seconds / period) * Math.PI * 2 + phase);
    context.clearRect(0, 0, WIDTH, HEIGHT);
    this.sprites.forEach(({ light, image }, index) => {
      const x = (light.x + light.dx * wave(light.tx, index)) * WIDTH - light.radius;
      // As faíscas sobem sem parar e piscam; as manchas só passeiam.
      const isSpark = !light.dy;
      const y = isSpark
        ? (1 - ((light.y + seconds / light.ty) % 1)) * (HEIGHT + light.radius * 2) -
          light.radius * 2
        : (light.y + light.dy * wave(light.ty, index * 2)) * HEIGHT - light.radius;
      context.globalAlpha = isSpark ? 0.7 + 0.3 * wave(3 + (index % 4), index) : 1;
      context.drawImage(image, x, y);
    });
  }
}
