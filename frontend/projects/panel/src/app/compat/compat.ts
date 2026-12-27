import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { buildQr } from '@muvuki/client';
import { BadgeComponent, ButtonComponent, CardComponent, ProgressComponent } from '@shyland-dev/ui';

type SocketState = 'connecting' | 'ok' | 'failed';

const SOCKET_LABELS: Record<SocketState, string> = {
  connecting: 'conectando',
  ok: 'ok',
  failed: 'falhou',
};

/** Página de diagnóstico: mostra na própria tela o que funciona no navegador dela. */
@Component({
  selector: 'app-compat',
  imports: [BadgeComponent, ButtonComponent, CardComponent, ProgressComponent],
  templateUrl: './compat.html',
  styleUrl: './compat.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompatPage {
  protected readonly engine =
    /Chrom(?:e|ium)\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 'desconhecido';
  protected readonly userAgent = navigator.userAgent;
  protected readonly viewport = signal(this.readViewport());
  protected readonly seconds = signal(0);
  protected readonly clicks = signal(0);
  protected readonly socket = signal<SocketState>('connecting');
  protected readonly socketLabel = computed(() => SOCKET_LABELS[this.socket()]);
  protected readonly progress = computed(() => (this.seconds() * 10) % 110);
  protected readonly players = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly qr = buildQr(location.href);

  constructor() {
    const timer = setInterval(() => this.seconds.update((value) => value + 1), 1000);
    const onResize = () => this.viewport.set(this.readViewport());
    addEventListener('resize', onResize);

    const socket = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
    );
    socket.onopen = () => socket.send('ping');
    socket.onmessage = () => this.socket.set('ok');
    socket.onerror = () => this.socket.set('failed');

    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      removeEventListener('resize', onResize);
      socket.close();
    });
  }

  protected click(): void {
    this.clicks.update((value) => value + 1);
  }

  private readViewport(): string {
    return `${innerWidth} x ${innerHeight} @${devicePixelRatio}`;
  }
}
