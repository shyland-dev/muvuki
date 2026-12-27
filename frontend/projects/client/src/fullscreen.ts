import { Injectable, signal } from '@angular/core';

/** O Chromium 68 só tem os nomes com prefixo. */
type Root = HTMLElement & { webkitRequestFullscreen?: () => void };
type Page = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};

const STORAGE_KEY = 'muvuki.fullscreen';

/** Tela cheia: some a barra do navegador. O navegador só deixa entrar em resposta a um toque. */
@Injectable({ providedIn: 'root' })
export class Fullscreen {
  private readonly root = document.documentElement as Root;
  private readonly page = document as Page;
  /** O iPhone não tem tela cheia para páginas. */
  readonly isSupported = !!(this.root.requestFullscreen ?? this.root.webkitRequestFullscreen);
  readonly isOn = signal(false);
  /** Entrar no próximo toque. */
  private isDue = true;
  private isRefused = readRefusal();

  constructor() {
    const update = () =>
      this.isOn.set(!!(this.page.fullscreenElement ?? this.page.webkitFullscreenElement));
    for (const event of ['fullscreenchange', 'webkitfullscreenchange'])
      document.addEventListener(event, update);
  }

  enter(): void {
    if (this.root.requestFullscreen) this.root.requestFullscreen().catch(() => undefined);
    else this.root.webkitRequestFullscreen?.();
  }

  /** Pede a tela cheia no próximo toque, a menos que a pessoa tenha desligado. */
  request(): void {
    this.isDue = true;
  }

  onTouch(): void {
    if (!this.isDue) return;
    // Uma vez por pedido: quem sai por conta própria não volta a cada toque.
    this.isDue = false;
    if (!this.isOn() && !this.isRefused) this.enter();
  }

  /** Escolha da própria pessoa: vale também para as próximas partidas. */
  toggle(): void {
    if (this.isOn()) {
      this.remember(true);
      if (this.page.exitFullscreen) this.page.exitFullscreen().catch(() => undefined);
      else this.page.webkitExitFullscreen?.();
    } else {
      this.remember(false);
      this.enter();
    }
  }

  private remember(isRefused: boolean): void {
    this.isRefused = isRefused;
    try {
      if (isRefused) localStorage.setItem(STORAGE_KEY, 'off');
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Armazenamento bloqueado: vale até a página fechar.
    }
  }
}

function readRefusal(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'off';
  } catch {
    return false;
  }
}
