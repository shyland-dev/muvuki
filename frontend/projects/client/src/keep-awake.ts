import { Injectable, effect, inject } from '@angular/core';
import { CLIENT_ROLE, RoomSocket } from './room-socket';

const WATCH_MS = 5_000;
/** Um painel lento demora a tocar: recriar o vídeo sem parar só o atrasaria mais. */
const MAX_WAIT_CHECKS = 12;

/**
 * Impede o painel, sempre, e o aparelho, com sala aberta, de apagar ou bloquear a tela.
 * No aparelho usa o Wake Lock e, sem ele, um vídeo mudo atrás da página.
 * No painel o vídeo toca sempre: a LG só segura o protetor de tela com vídeo em tela cheia, e em algumas o pedido
 * de Wake Lock nunca responde. É um vídeo preto e minúsculo: o que se vê é o `Backdrop`, por cima dele. `data-awake` no <html> mostra o que está valendo.
 */
@Injectable({ providedIn: 'root' })
export class KeepAwake {
  private readonly socket = inject(RoomSocket);
  private readonly isPanel = inject(CLIENT_ROLE) === 'screen';
  private lock: WakeLockSentinel | null = null;
  private video: HTMLVideoElement | null = null;
  private requesting = false;
  private lastTime = 0;
  /** Checagens até recriar um vídeo parado: dobram a cada tentativa sem efeito. */
  private patience = 1;
  private stalled = 0;
  private watch: ReturnType<typeof setInterval> | undefined;

  constructor() {
    effect(() => {
      if (this.isNeeded) this.hold();
      else this.release();
    });
    // O sistema solta o bloqueio quando a página some, e alguns só liberam vídeo e som depois de um toque.
    document.addEventListener('visibilitychange', () => this.hold());
    for (const event of ['click', 'keydown'])
      document.addEventListener(event, () => this.hold(true));
  }

  /** O painel fica na tela inicial esperando alguém criar a sala: lá a tela também não pode apagar. */
  private get isNeeded(): boolean {
    return this.socket.room() !== null || this.isPanel;
  }

  private hold(touched = false): void {
    if (!this.isNeeded || document.visibilityState !== 'visible') return;
    this.watch ??= setInterval(() => this.check(), WATCH_MS);
    if (this.isPanel) void this.playVideo(touched);
    void this.requestLock();
  }

  private async requestLock(): Promise<void> {
    if (this.requesting || (this.lock && !this.lock.released)) return;
    this.requesting = true;
    try {
      this.lock = 'wakeLock' in navigator ? await navigator.wakeLock.request('screen') : null;
    } catch {
      // Negado, por exemplo com pouca bateria: resta o vídeo.
      this.lock = null;
    }
    this.requesting = false;
    // A sala pode ter fechado durante o pedido.
    if (!this.isNeeded) return this.release();
    if (this.isPanel) return;
    if (this.lock) {
      this.stopVideo();
      document.documentElement.dataset['awake'] = 'lock';
    } else await this.playVideo();
  }

  /** O painel pode parar o vídeo sozinho, por exemplo ao trocar de entrada: parado, ele é criado de novo. */
  private check(): void {
    if (!this.video || document.visibilityState !== 'visible') return;
    const { currentTime } = this.video;
    if (currentTime !== this.lastTime) {
      this.lastTime = currentTime;
      this.patience = 1;
      this.stalled = 0;
      return;
    }
    if (++this.stalled < this.patience) return;
    this.stalled = 0;
    this.patience = Math.min(this.patience * 2, MAX_WAIT_CHECKS);
    this.stopVideo();
    void this.playVideo();
  }

  private release(): void {
    void this.lock?.release();
    this.lock = null;
    clearInterval(this.watch);
    this.watch = undefined;
    this.stopVideo();
    delete document.documentElement.dataset['awake'];
  }

  /** No painel, com som: a trilha é silenciosa, mas vídeo mudo pode não contar como vídeo tocando. */
  private async playVideo(touched = false): Promise<void> {
    const video = (this.video ??= this.createVideo());
    if (touched && this.isPanel) video.muted = false;
    if (!video.paused) return;
    try {
      await video.play();
    } catch {
      // Som só depois de um toque: até lá, mudo.
      if (video !== this.video || video.muted) return;
      video.muted = true;
      return this.playVideo();
    }
    document.documentElement.dataset['awake'] = 'video';
  }

  private stopVideo(): void {
    this.video?.pause();
    this.video?.remove();
    this.video = null;
  }

  private createVideo(): HTMLVideoElement {
    const video = document.createElement('video');
    video.className = 'awake-video';
    video.muted = !this.isPanel;
    // Em vez de `loop`: cada volta conta como um vídeo novo começando.
    video.addEventListener('ended', () => void this.playVideo());
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    for (const type of ['mp4', 'webm']) {
      const source = document.createElement('source');
      source.src = `media/awake.${type}`;
      source.type = `video/${type}`;
      video.append(source);
    }
    document.body.append(video);
    return video;
  }
}
