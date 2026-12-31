import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { EffectsMode, measureFps } from '@muvuki/client';
import { buildQr } from '@muvuki/client/qr';
import { BadgeComponent, ButtonComponent, CardComponent, ProgressComponent } from '@shyland-dev/ui';

type SocketState = 'connecting' | 'ok' | 'failed';

const SOCKET_LABELS: Record<SocketState, string> = {
  connecting: 'conectando',
  ok: 'ok',
  failed: 'falhou',
};

const SOCKET_TIMEOUT_MS = 10_000;
/** Antes disso a página ainda carrega, e a medida sairia pior que a real. */
const SETTLE_MS = 4_000;

function canStore(): boolean {
  try {
    localStorage.setItem('muvuki.compat', '1');
    localStorage.removeItem('muvuki.compat');
    return true;
  } catch {
    return false;
  }
}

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
  /** Código de fechamento da conexão que não abriu. */
  protected readonly closeCode = signal<number | null>(null);
  protected readonly socketLabel = computed(
    () => SOCKET_LABELS[this.socket()] + (this.closeCode() ? ` (${this.closeCode()})` : ''),
  );
  protected readonly fps = signal<number | null>(null);
  protected readonly effects = inject(EffectsMode);
  /** Do endereço aberto até o app rodar. */
  protected readonly boot = Math.round(performance.now() / 100) / 10;
  protected readonly storage = canStore() ? 'ok' : 'bloqueado';
  protected readonly hardware = `${navigator.hardwareConcurrency} núcleos, ${
    (navigator as { deviceMemory?: number }).deviceMemory ?? '?'
  } GB`;
  protected readonly progress = computed(() => (this.seconds() * 10) % 110);
  protected readonly players = [1, 2, 3, 4, 5, 6, 7, 8];
  /** O resultado inteiro, para ler com o celular e mandar a quem vai investigar. */
  protected readonly qr = computed(() =>
    buildQr(
      [
        `Muvuki: ${document.querySelector<HTMLMetaElement>('meta[name="release"]')?.content ?? 'dev'}`,
        `WebSocket: ${this.socketLabel()}`,
        `Storage: ${this.storage === 'ok'}`,
        `CPU: ${navigator.hardwareConcurrency}, RAM: ${(navigator as { deviceMemory?: number }).deviceMemory ?? '?'}`,
        `FPS: ${this.fps() ?? '?'}, light: ${this.effects.isLight()}, boot: ${this.boot} s`,
        `Screen: ${this.viewport()}`,
        this.userAgent.slice(0, 250),
      ].join('\n'),
    ),
  );

  constructor() {
    const timer = setInterval(() => this.seconds.update((value) => value + 1), 1000);
    const onResize = () => this.viewport.set(this.readViewport());
    addEventListener('resize', onResize);

    const socket = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
    );
    socket.onopen = () => socket.send('ping');
    socket.onmessage = () => this.socket.set('ok');
    socket.onclose = ({ code }) => {
      if (this.socket() === 'ok') return;
      this.socket.set('failed');
      this.closeCode.set(code);
    };
    // Presa em `connecting`, a conexão não dá erro nenhum.
    const giveUp = setTimeout(() => {
      if (this.socket() === 'connecting') this.socket.set('failed');
    }, SOCKET_TIMEOUT_MS);
    let isOpen = true;
    const measure = async () => {
      while (isOpen) {
        const fps = await measureFps();
        if (fps !== null) this.fps.set(Math.round(fps));
      }
    };
    const settle = setTimeout(() => void measure(), SETTLE_MS);

    inject(DestroyRef).onDestroy(() => {
      isOpen = false;
      clearTimeout(settle);
      clearInterval(timer);
      clearTimeout(giveUp);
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
