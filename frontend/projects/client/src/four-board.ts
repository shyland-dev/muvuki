import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { FOUR, type FourBoard } from '@muvuki/shared';
import { RoomSocket } from './room-socket';
import { I18n } from './i18n/i18n';

/** Tabuleiro do Quatro em Linha, na largura de quem o usa. Com `playable`, cada coluna é um botão. */
@Component({
  selector: 'mv-four-board',
  template: `
    <svg viewBox="0 0 70 60" aria-hidden="true">
      <rect width="70" height="60" rx="4" fill="var(--shy-neutral-700)" />
      @for (cell of board().cells; track $index) {
        <circle
          [attr.cx]="($index % 7) * 10 + 5"
          [attr.cy]="row($index) * 10 + 5"
          r="4.1"
          [attr.fill]="cell ? colors()[cell - 1] : 'var(--shy-neutral-950)'"
          [class.piece]="cell"
        />
        @if (board().line.includes($index)) {
          <circle
            class="won"
            [attr.cx]="($index % 7) * 10 + 5"
            [attr.cy]="row($index) * 10 + 5"
            r="2"
            fill="white"
          />
        }
      }
    </svg>
    @if (playable()) {
      <div class="columns">
        @for (column of columns; track column) {
          <button
            type="button"
            [attr.aria-label]="i18n.text().fourColumn(column + 1)"
            [disabled]="board().cells[column] !== 0"
            (click)="pick.emit(column)"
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
    .piece {
      animation-name: four-drop;
      animation-duration: 300ms;
      animation-timing-function: ease-in;
      animation-fill-mode: backwards;
    }
    .won {
      animation-name: four-blink;
      animation-duration: 500ms;
      animation-iteration-count: infinite;
      animation-direction: alternate;
    }
    .columns {
      display: grid;
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      grid-template-columns: repeat(7, 1fr);
    }
    button {
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      background-color: transparent;
      cursor: pointer;
    }
    button:not(:disabled):active {
      background-color: rgba(255, 255, 255, 0.18);
    }
    @media (hover: hover) {
      button:not(:disabled):hover {
        background-color: rgba(255, 255, 255, 0.12);
      }
    }
    @keyframes four-drop {
      from {
        transform: translateY(-60px);
      }
    }
    @keyframes four-blink {
      to {
        opacity: 0.2;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FourBoardView {
  readonly board = input.required<FourBoard>();
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly columns = Array.from({ length: FOUR.columns }, (_, column) => column);
  protected readonly colors = computed(() =>
    this.board().players.map((id) => {
      const player = this.socket.room()?.players.find((item) => item.id === id);
      return `var(--muvuki-player-${player?.color ?? 0})`;
    }),
  );
  protected readonly row = (index: number) => Math.floor(index / FOUR.columns);
}
