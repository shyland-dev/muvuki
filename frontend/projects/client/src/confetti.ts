import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { RoomView } from '@muvuki/shared';
import { EffectsMode } from './effects-mode';

/** Quantos papéis e quantas vezes cada um cai. */
const SIZES = {
  round: { pieces: 10, falls: 1 },
  match: { pieces: 16, falls: 1 },
  party: { pieces: 20, falls: 2 },
} as const;
const SHAPES = ['strip', 'square', 'dot'] as const;

/** As cores de quem ganhou a rodada que acabou de fechar. Nada se ela corre, ninguém pontuou ou o grupo perdeu. */
export function roundWinners(room: RoomView | null): readonly number[] {
  const game = room?.game;
  if (!room || game?.phase !== 'reveal' || ('won' in game && game.won === false)) return [];
  const scores = room.match?.rounds.at(-1) ?? [];
  const best = Math.max(0, ...scores.map(({ points }) => points));
  if (!best) return [];
  const winners = scores.filter(({ points }) => points === best).map(({ playerId }) => playerId);
  return room.players.filter(({ id }) => winners.includes(id)).map(({ color }) => color);
}

/** Chuva de confete de uma vitória. Poucos papéis, com uma animação só em cada: as TVs antigas travavam com mais. */
@Component({
  selector: 'mv-confetti',
  template: `
    @for (piece of pieces(); track $index) {
      <i
        [class]="piece.shape"
        [style.left.%]="piece.left"
        [style.animation-delay.ms]="piece.delay"
        [style.animation-duration.ms]="piece.duration"
        [style.animation-iteration-count]="falls()"
        [style.background-color]="'var(--muvuki-player-' + piece.color + ')'"
      ></i>
    }
  `,
  styles: `
    :host {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: 1;
      overflow-x: hidden;
      overflow-y: hidden;
      pointer-events: none;
    }

    i {
      position: absolute;
      top: 0;
      width: calc(var(--shy-responsive-unit) * 7);
      height: calc(var(--shy-responsive-unit) * 11);
      animation-name: fall;
      animation-timing-function: linear;
      animation-fill-mode: both;
    }

    .strip {
      width: calc(var(--shy-responsive-unit) * 4);
      height: calc(var(--shy-responsive-unit) * 18);
    }

    .dot {
      height: calc(var(--shy-responsive-unit) * 7);
      border-top-left-radius: 50%;
      border-top-right-radius: 50%;
      border-bottom-right-radius: 50%;
      border-bottom-left-radius: 50%;
    }

    @keyframes fall {
      from {
        opacity: 1;
        transform: translateY(calc(var(--shy-responsive-unit) * -20));
      }
      80% {
        opacity: 1;
      }
      to {
        opacity: 0;
        transform: translateY(calc(var(--shy-dynamic-height-unit) * 100)) rotate(400deg);
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Confetti {
  readonly size = input<keyof typeof SIZES>('match');
  /** Cores dos jogadores a festejar. Sem elas, todas. */
  readonly colors = input<readonly number[]>([]);
  private readonly effects = inject(EffectsMode);
  protected readonly falls = computed(() => SIZES[this.size()].falls);
  /** O sorteio não depende das cores: cada estado da sala traz uma lista nova, e os papéis não podem pular. */
  private readonly drops = computed(() =>
    Array.from({ length: SIZES[this.size()].pieces }, (_, index) => ({
      left: Math.random() * 98,
      delay: Math.random() * 800,
      duration: 2_400 + Math.random() * 1_900,
      shape: SHAPES[index % SHAPES.length]!,
    })),
  );
  protected readonly pieces = computed(() => {
    if (this.effects.isLight()) return [];
    const colors = this.colors();
    return this.drops().map((drop, index) => ({
      ...drop,
      color: colors.length ? colors[index % colors.length]! : (index % 12) + 1,
    }));
  });
}
