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
    const { deviceMemory = 1 } = navigator as { deviceMemory?: number };
    const choice = this.choice();
    this.setLight(choice === 'light' || (choice === 'auto' && deviceMemory < 1));
  }

  private setLight(isLight: boolean): void {
    this.isLight.set(isLight);
    // `toggleAttribute` só existe a partir do Chromium 69.
    if (isLight) document.documentElement.dataset['light'] = '';
    else delete document.documentElement.dataset['light'];
  }

  /** Só desce para os leves: voltar sozinho faria a tela alternar entre os dois. */
  private async watch(): Promise<void> {
    if (this.choice() === 'auto' && !this.isLight()) {
      const fps = await measureFps();
      if (fps !== null) this.slowSamples = fps < MIN_FPS ? this.slowSamples + 1 : 0;
      if (this.slowSamples >= 2 && this.choice() === 'auto') this.setLight(true);
    }
    setTimeout(() => void this.watch(), this.slowSamples ? SAMPLE_MS : NEXT_SAMPLE_MS);
  }
}
