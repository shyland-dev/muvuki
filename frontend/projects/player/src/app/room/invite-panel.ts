import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { I18n } from '@muvuki/client';
import type { buildQr } from '@muvuki/client/qr';
import type { RoomAccess } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

/** Nas salas sem painel, o convite que ficaria nele. */
@Component({
  selector: 'app-invite-panel',
  imports: [ButtonComponent],
  template: `
    @let t = i18n.text();
    <svg
      class="qr"
      role="img"
      [attr.viewBox]="qr()?.viewBox"
      [attr.aria-label]="t.qrCode"
      [style.visibility]="qr() ? null : 'hidden'"
    >
      <path [attr.d]="qr()?.path" />
    </svg>
    <div class="side">
      <strong class="code" data-testid="code">{{ code() }}</strong>
      <button shyButton type="button" size="sm" block (click)="share()">
        {{ copied() ? t.inviteCopied : t.invite }}
      </button>
    </div>
    <p class="hint">
      {{ t.inviteHint }}
      @if (access() === 'password') {
        {{ t.invitePassword }}
      }
    </p>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: auto 1fr;
      align-items: center;
      row-gap: calc(var(--shy-responsive-unit) * 5);
      column-gap: calc(var(--shy-responsive-unit) * 8);
      box-sizing: border-box;
      width: 100%;
      max-width: calc(var(--shy-responsive-unit) * 260);
      padding-top: calc(var(--shy-responsive-unit) * 7);
      padding-right: calc(var(--shy-responsive-unit) * 7);
      padding-bottom: calc(var(--shy-responsive-unit) * 7);
      padding-left: calc(var(--shy-responsive-unit) * 7);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
      background-color: var(--shy-color-surface);
    }

    .qr {
      width: calc(var(--shy-responsive-unit) * 56);
      height: calc(var(--shy-responsive-unit) * 56);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 4);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 4);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 4);
      background-color: white;
    }

    .side {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 4);
      min-width: 0;
    }

    .code {
      color: var(--muvuki-accent-text);
      font-size: calc(var(--shy-responsive-unit) * 18);
      letter-spacing: calc(var(--shy-responsive-unit) * 1.5);
      line-height: 1.1;
      text-align: center;
    }

    .hint {
      grid-column-start: 1;
      grid-column-end: -1;
      margin-top: 0;
      margin-bottom: 0;
      color: var(--shy-color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvitePanel {
  readonly code = input.required<string>();
  readonly access = input.required<RoomAccess>();
  protected readonly i18n = inject(I18n);
  private readonly link = computed(() => `${location.origin}/play/${this.code()}`);
  /** O gerador do QR Code pesa: vem depois da tela. Se ele faltar, o código e o botão continuam valendo. */
  private readonly draw = signal<{ build: typeof buildQr } | null>(null);
  protected readonly qr = computed(() => this.draw()?.build(this.link()));
  protected readonly copied = signal(false);

  constructor() {
    void import('@muvuki/client/qr').then(
      ({ buildQr }) => this.draw.set({ build: buildQr }),
      () => undefined,
    );
  }

  /** O menu de compartilhar do aparelho ou, sem ele, a área de transferência. */
  protected async share(): Promise<void> {
    const url = this.link();
    try {
      if (navigator.share) return await navigator.share({ title: 'Muvuki', url });
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2_500);
    } catch {
      // Quem fecha o menu desiste de convidar. O código e o QR Code continuam na tela.
    }
  }
}
