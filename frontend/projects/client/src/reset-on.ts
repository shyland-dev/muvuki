import { computed, linkedSignal, untracked, type WritableSignal } from '@angular/core';

/**
 * O que a pessoa está montando no aparelho: recomeça só quando `key` muda.
 * Com `linkedSignal` direto, cada mudança na sala, como a jogada de outra pessoa, apagava tudo.
 */
export function resetOn<T>(key: () => unknown, initial: () => T): WritableSignal<T> {
  return linkedSignal({ source: computed(key), computation: () => untracked(initial) });
}
