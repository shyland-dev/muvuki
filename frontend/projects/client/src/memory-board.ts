import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import type { MemoryView } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

/** Mesa do jogo da Memória, igual no painel e no aparelho para a posição das cartas bater. */
@Component({
  selector: 'mv-memory-board',
  template: `
    @for (card of cards(); track $index) {
      <button
        type="button"
        class="card"
        [class.up]="card.face"
        [disabled]="!active() || card.face !== null"
        [attr.aria-label]="card.face ? i18n.text().avatars[card.face] : i18n.text().hiddenCard"
        [style.--muvuki-owner-color]="
          card.ownerId ? 'var(--muvuki-player-' + colorOf(card.ownerId) + ')' : null
        "
        (click)="flip.emit($index)"
      >
        @if (card.face; as face) {
          <img alt="" [src]="'avatars/' + face + '.svg'" />
        }
      </button>
    }
  `,
  styles: `
    /* --muvuki-memory-size: lado de cada carta. */
    :host {
      display: grid;
      grid-template-columns: repeat(6, auto);
      justify-content: center;
      row-gap: calc(var(--shy-responsive-unit) * 4);
      column-gap: calc(var(--shy-responsive-unit) * 4);
    }

    .card {
      display: grid;
      align-content: center;
      justify-content: center;
      box-sizing: border-box;
      width: var(--muvuki-memory-size);
      height: var(--muvuki-memory-size);
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-width: calc(var(--shy-responsive-unit) * 2);
      border-top-style: solid;
      border-top-color: var(--muvuki-owner-color, var(--shy-color-neutral-soft));
      border-right-width: calc(var(--shy-responsive-unit) * 2);
      border-right-style: solid;
      border-right-color: var(--muvuki-owner-color, var(--shy-color-neutral-soft));
      border-bottom-width: calc(var(--shy-responsive-unit) * 2);
      border-bottom-style: solid;
      border-bottom-color: var(--muvuki-owner-color, var(--shy-color-neutral-soft));
      border-left-width: calc(var(--shy-responsive-unit) * 2);
      border-left-style: solid;
      border-left-color: var(--muvuki-owner-color, var(--shy-color-neutral-soft));
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: var(--shy-primary-700);
    }

    .up {
      animation-name: muvuki-flip;
      animation-duration: 350ms;
      background-color: white;
    }

    img {
      width: calc(var(--muvuki-memory-size) * 0.74);
      height: calc(var(--muvuki-memory-size) * 0.74);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MemoryBoard {
  readonly cards = input.required<MemoryView['cards']>();
  /** Se o toque vira cartas. */
  readonly active = input(false);
  readonly flip = output<number>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);

  protected colorOf(playerId: string): number {
    return this.socket.room()?.players.find((player) => player.id === playerId)?.color ?? 1;
  }
}
