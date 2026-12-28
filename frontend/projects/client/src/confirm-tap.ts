import { signal } from '@angular/core';

const ARMED_MS = 3_000;

/** Dois toques para o que não dá para desfazer: o primeiro arma o botão por um instante, e o segundo vale. */
export class ConfirmTap {
  /** O botão que espera o segundo toque. */
  readonly armed = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Verdadeiro no segundo toque no mesmo botão. */
  tap(key: string): boolean {
    clearTimeout(this.timer);
    const isSecond = this.armed() === key;
    this.armed.set(isSecond ? null : key);
    if (!isSecond) this.timer = setTimeout(() => this.armed.set(null), ARMED_MS);
    return isSecond;
  }
}
