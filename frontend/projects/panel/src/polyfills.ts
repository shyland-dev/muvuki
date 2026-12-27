// Polyfills do painel. Alvo: Chromium 68 (LG webOS 5.x, 2020). O conjunto inteiro, e não uma lista escolhida a dedo:
// uma API nova usada pelo Angular ou pela ui quebraria o painel sem aviso.
import 'core-js/stable';

// WeakRef não tem polyfill fiel: esta versão guarda referência forte (o objeto não é coletado).
if (!('WeakRef' in globalThis)) {
  class StrongRef<T extends object> {
    constructor(private readonly target: T) {}
    deref(): T {
      return this.target;
    }
  }
  Object.defineProperty(globalThis, 'WeakRef', {
    value: StrongRef,
    configurable: true,
    writable: true,
  });
}
