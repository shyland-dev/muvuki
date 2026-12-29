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
import { EffectsMode, RoomSocket } from '@muvuki/client';

/** Pequeno de propósito: as manchas são suaves, e quem amplia para a tela toda é a placa de vídeo. */
const WIDTH = 160;
const HEIGHT = 90;
/**
 * Cada quadro obriga a TV a juntar a tela inteira de novo. Cinco por segundo bastam: as manchas são borradas e andam
 * devagar.
 */
const FRAME_MS = 200;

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

const GLOWS: readonly Light[] = [
  { color: PINK, alpha: 0.42, radius: 47, x: 0.2, y: 0.1, dx: 0.18, dy: 0.14, tx: 62, ty: 46 },
  { color: BLUE, alpha: 0.34, radius: 45, x: 0.6, y: 0.18, dx: 0.2, dy: 0.16, tx: 74, ty: 54 },
  { color: PURPLE, alpha: 0.4, radius: 50, x: 0.28, y: 0.78, dx: 0.2, dy: 0.14, tx: 58, ty: 68 },
  { color: TEAL, alpha: 0.2, radius: 42, x: 0.45, y: 0.45, dx: 0.24, dy: 0.2, tx: 82, ty: 52 },
  { color: PINK, alpha: 0.3, radius: 40, x: 0.75, y: 0.85, dx: 0.18, dy: 0.12, tx: 70, ty: 44 },
  { color: LIME, alpha: 0.12, radius: 37, x: 0.95, y: 0.5, dx: 0.1, dy: 0.3, tx: 86, ty: 72 },
];

/** Uma mancha pronta: desenhar a imagem custa bem menos que calcular o degradê a cada quadro. */
function buildSprite({ color, alpha, radius }: Light): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = radius * 2;
  const context = sprite.getContext('2d')!;
  const gradient = context.createRadialGradient(radius, radius, 0, radius, radius, radius);
  gradient.addColorStop(0, `rgba(${color}, ${alpha})`);
  gradient.addColorStop(0.4, `rgba(${color}, ${alpha * 0.55})`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, radius * 2, radius * 2);
  return sprite;
}

/**
 * Fundo animado do painel, parado durante os jogos: a TV fica livre para eles. Fica entre a página e o vídeo preto do
 * `KeepAwake`, e é transparente: coberto por algo opaco, o vídeo poderia deixar de contar como vídeo na tela.
 */
@Component({
  selector: 'app-backdrop',
  template: `<canvas #canvas [width]="width" [height]="height"></canvas>`,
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
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Backdrop {
  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly effects = inject(EffectsMode);
  private readonly socket = inject(RoomSocket);
  private readonly isStill = computed(
    () =>
      this.effects.isLight() ||
      this.socket.room()?.phase === 'playing' ||
      this.socket.room()?.settings.options.background === false,
  );
  private readonly sprites = GLOWS.map((light) => ({ light, image: buildSprite(light) }));
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    afterNextRender(() => this.draw());
    effect(() => {
      clearTimeout(this.timer);
      if (!this.isStill()) this.schedule();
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
      const y = (light.y + light.dy * wave(light.ty, index * 2)) * HEIGHT - light.radius;
      context.drawImage(image, x, y);
    });
  }
}
