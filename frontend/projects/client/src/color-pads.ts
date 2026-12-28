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
import { SEQUENCE_STEP_MS } from '@muvuki/shared';
import { Ink } from './cards';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Os quatro botões da Sequência. Com `sequence`, acende uma cor por vez no ritmo do servidor. */
@Component({
  selector: 'mv-color-pads',
  imports: [Ink],
  template: `
    @for (ink of i18n.inks(); track $index; let index = $index) {
      <button
        type="button"
        class="pad"
        [class.dim]="!enabled() && lit() !== index"
        [disabled]="!enabled()"
        [attr.aria-label]="ink"
        [style.background-color]="'var(--muvuki-ink-' + index + ')'"
        (click)="pressed.emit(index)"
      >
        <mv-ink [ink]="index" dark />
      </button>
    }
  `,
  styles: `
    :host {
      --muvuki-ink-size: calc(var(--muvuki-pad-size) * 0.4);

      display: grid;
      grid-template-columns: var(--muvuki-pad-columns, auto auto);
      justify-content: center;
      row-gap: calc(var(--shy-responsive-unit) * 5);
      column-gap: calc(var(--shy-responsive-unit) * 5);
    }

    .pad {
      width: var(--muvuki-pad-size);
      height: var(--muvuki-pad-size);
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 8);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 8);
      text-align: center;
      touch-action: manipulation;
    }

    .pad:active:not(:disabled) {
      opacity: 0.6;
    }

    .dim {
      opacity: 0.2;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorPads {
  readonly sequence = input<readonly number[] | null>(null);
  readonly remainingMs = input(0);
  readonly enabled = input(false, { transform: booleanAttribute });
  readonly pressed = output<number>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly now = signal(performance.now());
  protected readonly lit = computed(() => {
    const sequence = this.sequence();
    if (!sequence) return null;
    // A apresentação termina junto com o prazo da etapa.
    const left = this.remainingMs() - Math.max(0, this.now() - this.socket.receivedAt());
    const position = sequence.length - left / SEQUENCE_STEP_MS;
    // O intervalo apagado separa duas cores iguais seguidas.
    return position >= 0 && position % 1 < 0.7 ? (sequence[Math.floor(position)] ?? null) : null;
  });

  constructor() {
    const timer = setInterval(() => this.now.set(performance.now()), 50);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
