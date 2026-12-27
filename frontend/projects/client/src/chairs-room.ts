import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { CHAIR_SPOTS, type ChairsView } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';

/** Uma cadeira. A largura vem de quem usa. */
@Component({
  selector: 'mv-chair',
  template: `
    <svg viewBox="0 0 40 44">
      <path d="M8 3h5v24H8zM8 25h25v6H8zM8 31h5v11H8zM28 31h5v11h-5z" fill="#ffb454" />
      <path d="M13 7h4v13h-4z" fill="#d98324" />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chair {}

/** A sala da Dança das Cadeiras: os lugares, as cadeiras e quem sentou. */
@Component({
  selector: 'mv-chairs-room',
  imports: [Chair, PlayerChip],
  template: `
    @for (spot of spots(); track $index) {
      <button
        type="button"
        [disabled]="!pickable()"
        [class.chair]="spot"
        [class.taken]="spot?.playerId"
        [attr.aria-label]="i18n.text().chairsSpot($index + 1)"
        (pointerdown)="pick.emit($index)"
        (keydown.enter)="pick.emit($index)"
        (keydown.space)="pick.emit($index)"
      >
        @if (spot) {
          <mv-chair />
          @if (spot.playerId; as id) {
            <mv-player mini [playerId]="id" />
          }
        }
      </button>
    }
  `,
  styles: `
    :host {
      --muvuki-avatar-size: calc(var(--muvuki-chair-size) * 0.5);

      display: grid;
      grid-template-columns: repeat(var(--muvuki-chair-columns), var(--muvuki-chair-size));
      grid-auto-rows: var(--muvuki-chair-size);
      justify-content: center;
      column-gap: calc(var(--muvuki-chair-size) * 0.12);
      row-gap: calc(var(--muvuki-chair-size) * 0.12);
    }

    button {
      position: relative;
      padding-top: 0;
      padding-right: 0;
      padding-bottom: 0;
      padding-left: 0;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      border-top-left-radius: calc(var(--muvuki-chair-size) * 0.16);
      border-top-right-radius: calc(var(--muvuki-chair-size) * 0.16);
      border-bottom-right-radius: calc(var(--muvuki-chair-size) * 0.16);
      border-bottom-left-radius: calc(var(--muvuki-chair-size) * 0.16);
      background-color: rgba(255, 255, 255, 0.07);
      touch-action: manipulation;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    .chair {
      background-color: rgba(255, 180, 84, 0.24);
    }

    .taken {
      background-color: rgba(255, 255, 255, 0.07);
    }

    mv-chair {
      width: 70%;
      margin-right: auto;
      margin-left: auto;
      animation-name: muvuki-pop;
      animation-duration: 200ms;
    }

    .taken mv-chair {
      opacity: 0.45;
    }

    mv-player {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      display: grid;
      align-items: center;
      justify-items: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChairsRoom {
  readonly chairs = input.required<ChairsView['chairs']>();
  readonly pickable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  protected readonly spots = computed(() =>
    Array.from(
      { length: CHAIR_SPOTS },
      (_, spot) => this.chairs().find((chair) => chair.spot === spot) ?? null,
    ),
  );
}
