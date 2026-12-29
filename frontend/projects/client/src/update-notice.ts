import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import type { RoomView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { Elapsed } from './elapsed';
import { I18n } from './i18n/i18n';
import { PageVersion } from './page-version';
import { RoomSocket } from './room-socket';

/** Sem resposta nesse tempo, o botão volta a valer. */
const BUSY_MS = 5_000;

/**
 * `later`: a partida termina antes. `waiting`: outra sala joga. `counting`: a contagem corre, e o botão a adianta.
 * `now`: o servidor está sendo trocado. `stale`: ele já trocou, e só esta página é antiga.
 */
export type UpdateKind = 'later' | 'waiting' | 'counting' | 'now' | 'stale';

export function updateKind(room: RoomView | null, isStale: boolean): UpdateKind | null {
  if (!room?.updating) return isStale && !room?.game ? 'stale' : null;
  if (room.game) return 'later';
  if (room.updateMs === null) return 'waiting';
  return room.updateMs ? 'counting' : 'now';
}

/** Avisa que há versão nova e, fora das partidas, oferece o botão para atualizar na hora. */
@Component({
  selector: 'mv-update-notice',
  imports: [ButtonComponent, Elapsed],
  template: `
    @if (kind(); as kind) {
      <div class="bar" [attr.data-update]="kind">
        <div>
          <p role="status">{{ i18n.text().updates[kind] }}</p>
          @if (kind === 'counting') {
            <mv-elapsed countdown [ms]="socket.room()?.updateMs ?? 0" />
          }
        </div>
        @if (hasButton()) {
          <button
            shyButton
            type="button"
            size="sm"
            class="action"
            loadingPosition="start"
            data-testid="update-now"
            [loading]="isBusy()"
            [loadingText]="i18n.text().updating"
            (click)="update()"
          >
            {{ i18n.text().updateButton }}
          </button>
        }
      </div>
    }
  `,
  styles: `
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-height: var(--muvuki-notice-height, 0);
      padding-top: calc(
        var(--muvuki-notice-padding, calc(var(--shy-responsive-unit) * 1.5)) +
          var(--shy-safe-area-top)
      );
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: var(--muvuki-notice-padding, calc(var(--shy-responsive-unit) * 1.5));
      padding-left: calc(var(--shy-responsive-unit) * 6);
      background-color: var(--shy-color-primary);
      color: var(--shy-color-on-primary);
      line-height: 1.2;
      text-align: center;
    }

    /* Com botão, ele é que leva a cor. */
    .bar[data-update='counting'],
    .bar[data-update='stale'] {
      background-color: var(--shy-color-surface);
      color: var(--shy-color-text);
    }

    /* Na mesma linha da contagem, que fica de fora para o leitor de tela não ler cada segundo. */
    p {
      display: inline;
      margin-top: 0;
      margin-bottom: 0;
    }

    mv-elapsed {
      margin-left: calc(var(--shy-responsive-unit) * 2);
      color: var(--muvuki-accent-text);
      font-weight: 700;
    }

    /* Margem no lugar do espaço da grade: em flexbox, ele não existe no Chromium 68. */
    .action {
      font-size: inherit;
      margin-top: calc(var(--shy-responsive-unit) * 2);
      margin-right: calc(var(--shy-responsive-unit) * 6);
      margin-bottom: calc(var(--shy-responsive-unit) * 2);
      margin-left: calc(var(--shy-responsive-unit) * 6);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UpdateNotice {
  protected readonly socket = inject(RoomSocket);
  protected readonly i18n = inject(I18n);
  private readonly page = inject(PageVersion);
  protected readonly kind = computed(() => updateKind(this.socket.room(), this.page.isStale()));
  /** Quem só assiste está dentro de outra página, que já tem o botão. */
  protected readonly hasButton = computed(
    () => !this.socket.watched && (this.kind() === 'counting' || this.kind() === 'stale'),
  );
  protected readonly isBusy = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected update(): void {
    this.isBusy.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.isBusy.set(false), BUSY_MS);
    if (this.kind() === 'stale') this.page.reload();
    else this.socket.send({ type: 'update.now' });
  }
}
