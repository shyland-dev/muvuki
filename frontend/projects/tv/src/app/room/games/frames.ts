import { computed, effect, signal, untracked, type Signal } from '@angular/core';

interface Board {
  readonly round: number;
  readonly step: number;
  readonly phase: string;
  readonly frames: readonly unknown[];
}

/**
 * Posição do quadro a mostrar, um a cada `ms`, parando no último.
 * O mesmo estado reenviado, como quando alguém reconecta, não recomeça a cena.
 */
export function playFrames(game: () => Board, ms: number): Signal<number> {
  const index = signal(0);
  const key = computed(() => `${game().round}-${game().step}-${game().phase}`);
  effect((onCleanup) => {
    key();
    index.set(0);
    if (untracked(game).frames.length === 1) return;
    const timer = setInterval(() => index.update((value) => value + 1), ms);
    onCleanup(() => clearInterval(timer));
  });
  return computed(() => Math.min(index(), game().frames.length - 1));
}

/** Leva uma peça a uma casa do tamanho dela. Em `%`, mudar o tamanho da janela não anima nada. */
export const move = (column: number, row: number) => `translate(${column * 100}%, ${row * 100}%)`;
