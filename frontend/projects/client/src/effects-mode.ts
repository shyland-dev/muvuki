import { Injectable, signal } from '@angular/core';

export const EFFECT_CHOICES = ['auto', 'full', 'light'] as const;
export type EffectChoice = (typeof EFFECT_CHOICES)[number];

const STORAGE_KEY = 'muvuki.effects';
/** A página ainda carrega nos primeiros segundos: medir antes disso daria um número pior que o real. */
const FIRST_SAMPLE_MS = 6_000;
const NEXT_SAMPLE_MS = 20_000;
const SAMPLE_MS = 3_000;
/** Abaixo disso em duas medidas seguidas, a tela não dá conta dos efeitos. */
const MIN_FPS = 22;
/** Abaixo disso, uma medida basta. */
const STUCK_FPS = 10;
/** Com pouca memória os efeitos começam leves, e só esta folga libera os completos. */
const SMOOTH_FPS = 45;
const SMALL_MEMORY_GB = 1;

function readChoice(): EffectChoice {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return EFFECT_CHOICES.find((choice) => choice === saved) ?? 'auto';
  } catch {
    return 'auto';
  }
}

/** Quadros por segundo da página durante `duration`, ou `null` se ela ficou escondida no meio. */
export function measureFps(duration = SAMPLE_MS): Promise<number | null> {
  return new Promise((resolve) => {
    let frames = 0;
    let isHidden = false;
    const start = performance.now();
    const count = () => {
      isHidden ||= document.visibilityState !== 'visible';
      const elapsed = performance.now() - start;
      if (elapsed >= duration) return resolve(isHidden ? null : (frames * 1000) / elapsed);
      frames++;
      requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
  });
}

/**
 * Efeitos completos ou leves. Nos leves o fundo fica parado, sem confete e sem animações contínuas (`data-light` no
 * <html>). No automático, a escolha vem da memória do aparelho e da fluidez medida.
 */
@Injectable({ providedIn: 'root' })
export class EffectsMode {
  readonly choice = signal(readChoice());
  readonly isLight = signal(false);
  private slowSamples = 0;
  /** Navegadores que não dizem a memória ficam com os efeitos completos. */
  private startsLight =
    ((navigator as { deviceMemory?: number }).deviceMemory ?? Infinity) <= SMALL_MEMORY_GB;

  constructor() {
    this.apply();
    setTimeout(() => void this.watch(), FIRST_SAMPLE_MS);
  }

  /** Passa para a próxima escolha: automático, completos e leves. */
  next(): void {
    const choice = EFFECT_CHOICES[(EFFECT_CHOICES.indexOf(this.choice()) + 1) % 3]!;
    this.choice.set(choice);
    this.slowSamples = 0;
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Armazenamento bloqueado: vale até a página fechar.
    }
    this.apply();
  }

  private apply(): void {
    const choice = this.choice();
    this.setLight(choice === 'light' || (choice === 'auto' && this.startsLight));
  }

  private setLight(isLight: boolean): void {
    this.isLight.set(isLight);
    // `toggleAttribute` só existe a partir do Chromium 69.
    if (isLight) document.documentElement.dataset['light'] = '';
    else delete document.documentElement.dataset['light'];
  }

  private judge(fps: number): void {
    if (this.isLight()) {
      this.startsLight = false;
      this.setLight(fps < SMOOTH_FPS);
      return;
    }
    this.slowSamples = fps < MIN_FPS ? this.slowSamples + 1 : 0;
    if (this.slowSamples >= 2 || fps < STUCK_FPS) this.setLight(true);
  }

  /** Os completos têm uma chance só: subir e descer de novo faria a tela alternar entre os dois. */
  private async watch(): Promise<void> {
    if (this.choice() === 'auto' && (!this.isLight() || this.startsLight)) {
      const fps = await measureFps();
      if (fps !== null && this.choice() === 'auto') this.judge(fps);
    }
    setTimeout(() => void this.watch(), this.slowSamples ? SAMPLE_MS : NEXT_SAMPLE_MS);
  }
}
