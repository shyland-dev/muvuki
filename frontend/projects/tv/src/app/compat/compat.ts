import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { BadgeComponent, ButtonComponent, CardComponent, ProgressComponent } from '@shyland-dev/ui';
import qrcode from 'qrcode-generator';

type SocketState = 'connecting' | 'ok' | 'failed';

const SOCKET_LABELS: Record<SocketState, string> = {
  connecting: 'conectando',
  ok: 'ok',
  failed: 'falhou',
};

/** Página de diagnóstico: mostra na própria TV o que funciona no navegador dela. */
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
  protected readonly qr = this.buildQr(location.href);

  constructor() {
    const timer = setInterval(() => this.seconds.update((value) => value + 1), 1000);
    const onResize = () => this.viewport.set(this.readViewport());
    addEventListener('resize', onResize);

    const socket = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
    );
    socket.onopen = () => socket.send('ping');
    socket.onmessage = (event) => this.socket.set(event.data === 'pong' ? 'ok' : 'failed');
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

  private buildQr(text: string): { size: number; path: string } {
    const code = qrcode(0, 'M');
    code.addData(text);
    code.make();
    const size = code.getModuleCount();
    let path = '';
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        if (code.isDark(row, column)) path += `M${column} ${row}h1v1h-1z`;
      }
    }
    return { size, path };
  }
}
