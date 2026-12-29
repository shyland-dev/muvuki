import { Injectable, afterRenderEffect, inject } from '@angular/core';
import { RoomSocket } from '@muvuki/client';

/** Abaixo disto ninguém lê do sofá. */
const SMALLEST = 0.5;
const TRIES = 6;

/**
 * Ninguém rola a tela de uma TV: se o conteúdo passa dela, a unidade responsiva encolhe até caber.
 * A medida vem antes de o navegador pintar, então nada pisca. Só volta a crescer quando a tela muda de assunto.
 */
@Injectable({ providedIn: 'root' })
export class FitScreen {
  private readonly socket = inject(RoomSocket);
  private readonly root = document.documentElement;
  private fit = 1;
  private subject = '';

  constructor() {
    afterRenderEffect(() => {
      this.socket.room();
      this.update();
    });
    // Páginas do guia, fontes que chegam depois e o tamanho da janela não passam pelo estado da sala.
    // Fora do aviso do observador: mudar o tamanho dentro dele é um erro para o navegador.
    new ResizeObserver(() => requestAnimationFrame(() => this.update())).observe(document.body);
    addEventListener('resize', () => this.update());
  }

  private update(): void {
    const stage = document.querySelector<HTMLElement>('[data-stage]');
    // Em pé sobra altura e a página pode rolar, como em um celular.
    const isFixed = stage && innerWidth >= innerHeight;
    const room = this.socket.room();
    const votes = room?.players.filter(({ vote }) => vote).length;
    const subject = [stage?.dataset['stage'], room?.players.length, votes, innerWidth, innerHeight];
    if (subject.join() !== this.subject) {
      this.subject = subject.join();
      this.set(1);
    }
    if (!isFixed) return this.set(1);
    for (let tries = 0; tries < TRIES && this.fit > SMALLEST; tries++) {
      const extra = Math.max(
        (this.root.scrollHeight - 1) / innerHeight,
        (this.root.scrollWidth - 1) / innerWidth,
      );
      if (extra <= 1) return;
      this.set(Math.max(SMALLEST, (this.fit / extra) * 0.995));
    }
  }

  private set(fit: number): void {
    if (fit === this.fit) return;
    this.fit = fit;
    if (fit === 1) this.root.style.removeProperty('--muvuki-fit');
    else this.root.style.setProperty('--muvuki-fit', fit.toFixed(3));
  }
}
