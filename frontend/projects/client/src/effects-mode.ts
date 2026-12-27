import { Injectable, computed, signal } from '@angular/core';
import { EFFECT_CHOICES, type EffectChoice, type LightReason } from '@muvuki/shared';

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
/** Depois de uma queda, as animações voltam a ser tentadas: às vezes o aparelho só estava ocupado. */
const RETRY_MS = 120_000;
const MAX_RETRIES = 2;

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
 * Animações completas ou leves. Nas leves o fundo fica parado, sem confete e sem movimento contínuo (`data-light` no
 * <html>). No automático, a escolha vem da memória do aparelho, da preferência do sistema e da fluidez medida.
 */
@Injectable({ providedIn: 'root' })
export class EffectsMode {
  readonly choice = signal(readChoice());
  /** Navegadores que não dizem a memória ficam com as animações completas. */
  private readonly weakness = signal<LightReason | null>(
    matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'calm'
      : ((navigator as { deviceMemory?: number }).deviceMemory ?? Infinity) <= SMALL_MEMORY_GB
        ? 'memory'
        : null,
  );
  /** Por que o automático desligou as animações, ou `null` se elas estão ligadas ou a escolha não é dele. */
  readonly reason = computed(() => (this.choice() === 'auto' ? this.weakness() : null));
  readonly isLight = computed(() => this.choice() === 'light' || this.reason() !== null);
  private slowSamples = 0;
  private retries = 0;
  private droppedAt = 0;

  constructor() {
    this.apply();
    setTimeout(() => void this.watch(), FIRST_SAMPLE_MS);
  }

  /** Passa para a próxima escolha: automáticas, ligadas e desligadas. */
  next(): void {
    this.choose(EFFECT_CHOICES[(EFFECT_CHOICES.indexOf(this.choice()) + 1) % 3]!);
  }

  choose(choice: EffectChoice): void {
    if (choice === this.choice()) return;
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
    const { dataset } = document.documentElement;
    // `toggleAttribute` só existe a partir do Chromium 69.
    if (this.isLight()) dataset['light'] = '';
    else delete dataset['light'];
    // Ligadas à força, valem mais que a preferência do sistema por menos movimento.
    if (this.choice() === 'full') dataset['moving'] = '';
    else delete dataset['moving'];
  }

  private judge(fps: number): void {
    if (this.weakness()) {
      // Com pouca memória, a folga nas leves libera as completas uma vez.
      if (this.weakness() === 'memory') this.weakness.set(fps < SMOOTH_FPS ? 'slow' : null);
      else if (fps >= SMOOTH_FPS) {
        this.retries++;
        this.weakness.set(null);
      }
      this.droppedAt = performance.now();
    } else {
      this.slowSamples = fps < MIN_FPS ? this.slowSamples + 1 : 0;
      if (this.slowSamples < 2 && fps >= STUCK_FPS) return;
      this.slowSamples = 0;
      this.droppedAt = performance.now();
      this.weakness.set('slow');
    }
    this.apply();
  }

  /** Tentativas contadas: ligar e desligar sem parar seria pior que ficar nas leves. */
  private get canJudge(): boolean {
    if (this.choice() !== 'auto' || this.weakness() === 'calm') return false;
    if (this.weakness() !== 'slow') return true;
    return this.retries < MAX_RETRIES && performance.now() - this.droppedAt > RETRY_MS;
  }

  private async watch(): Promise<void> {
    if (this.canJudge) {
      const fps = await measureFps();
      if (fps !== null && this.canJudge) this.judge(fps);
    }
    setTimeout(() => void this.watch(), this.slowSamples ? SAMPLE_MS : NEXT_SAMPLE_MS);
  }
}
