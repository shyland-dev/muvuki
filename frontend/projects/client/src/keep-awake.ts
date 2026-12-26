import { Injectable, effect, inject } from '@angular/core';
import { RoomSocket } from './room-socket';

/**
 * Impede a TV e o celular de apagar ou bloquear a tela enquanto houver sala aberta.
 * Usa o Wake Lock; onde ele não existe (TVs antigas) ou é negado, toca um vídeo mudo atrás da página,
 * da mesma cor do fundo. `data-awake` no <html> mostra qual dos dois está valendo.
 */
@Injectable({ providedIn: 'root' })
export class KeepAwake {
  private readonly socket = inject(RoomSocket);
  private lock: WakeLockSentinel | null = null;
  private video: HTMLVideoElement | null = null;
  private requesting = false;

  constructor() {
    effect(() => {
      if (this.socket.room()) void this.hold();
      else this.release();
    });
    // O sistema solta o bloqueio quando a página some, e alguns só liberam o vídeo depois de um toque.
    const retry = () => {
      if (this.socket.room()) void this.hold();
    };
    for (const event of ['visibilitychange', 'click', 'keydown'])
      document.addEventListener(event, retry);
  }

  private async hold(): Promise<void> {
    if (this.requesting || document.visibilityState !== 'visible') return;
    if (this.lock && !this.lock.released) return;
    this.requesting = true;
    try {
      this.lock = 'wakeLock' in navigator ? await navigator.wakeLock.request('screen') : null;
    } catch {
      // Negado, por exemplo com pouca bateria: resta o vídeo.
      this.lock = null;
    }
    this.requesting = false;
    // A sala pode ter fechado durante o pedido.
    if (!this.socket.room()) return this.release();
    if (this.lock) {
      this.stopVideo();
      document.documentElement.dataset['awake'] = 'lock';
    } else await this.playVideo();
  }

  private release(): void {
    void this.lock?.release();
    this.lock = null;
    this.stopVideo();
    delete document.documentElement.dataset['awake'];
  }

  private async playVideo(): Promise<void> {
    this.video ??= this.createVideo();
    if (!this.video.paused) return;
    try {
      await this.video.play();
      document.documentElement.dataset['awake'] = 'video';
    } catch {
      // Sem permissão para tocar sozinho: o próximo toque tenta de novo.
    }
  }

  private stopVideo(): void {
    this.video?.remove();
    this.video = null;
  }

  private createVideo(): HTMLVideoElement {
    const video = document.createElement('video');
    video.className = 'awake-video';
    video.muted = true;
    video.loop = true;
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
