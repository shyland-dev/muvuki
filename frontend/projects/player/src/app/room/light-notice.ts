import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18n, RoomSocket } from '@muvuki/client';
import type { EffectChoice, RoomView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

/** Avisa o dono de que o painel desligou as animações sozinho. Some quando ele escolhe. */
@Component({
  selector: 'app-light-notice',
  imports: [ButtonComponent],
  template: `
    @let t = i18n.text();
    @if (room().lightReason; as reason) {
      <p>{{ t.lightReasons[reason] }}</p>
      <button shyButton type="button" size="sm" block (click)="choose('full')">
        {{ t.forceEffects }}
      </button>
      <button shyButton type="button" size="sm" variant="outline" block (click)="choose('light')">
        {{ t.keepLight }}
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: 1fr 1fr;
      row-gap: calc(var(--shy-responsive-unit) * 5);
      column-gap: calc(var(--shy-responsive-unit) * 5);
      padding-top: calc(var(--shy-responsive-unit) * 6);
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: calc(var(--shy-responsive-unit) * 6);
      padding-left: calc(var(--shy-responsive-unit) * 6);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
      background-color: var(--shy-color-surface);
      font-size: calc(var(--shy-responsive-unit) * 8);
    }

    p {
      grid-column-start: 1;
      grid-column-end: -1;
      margin-top: 0;
      margin-bottom: 0;
    }
  `,
  host: { role: 'status', '[hidden]': '!room().lightReason' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LightNotice {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);

  protected choose(choice: EffectChoice): void {
    this.socket.send({ type: 'host.effects', choice });
  }
}
