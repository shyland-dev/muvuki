import { Injectable, afterRenderEffect, inject } from '@angular/core';
import { RoomSocket } from '@muvuki/client';

/** Abaixo disto ninguém lê do sofá. */
const SMALLEST = 0.5;
/** Em pé sobra altura: tudo parte deste tamanho e encolhe até caber na largura. */
const LARGEST_UPRIGHT = 1.6;
const TRIES = 6;

/**
 * Ninguém rola a tela de uma TV: se o conteúdo passa dela, a unidade responsiva encolhe até caber.
 * Em um painel em pé, ela também cresce, para usar a altura que sobra.
 * A medida vem antes de o navegador pintar, então nada pisca. Só volta a crescer quando a tela muda de assunto.
 */
@Injectable({ providedIn: 'root' })
export class FitScreen {
  private readonly socket = inject(RoomSocket);
  private readonly root = document.documentElement;
  private fit = 1;
  private subject = '';
  private votes = 0;
  private frame = 0;

  constructor() {
    afterRenderEffect(() => {
      this.socket.room();
      this.schedule();
    });
    // Páginas do guia, fontes que chegam depois e o tamanho da janela não passam pelo estado da sala.
    // Fora do aviso do observador: mudar o tamanho dentro dele é um erro para o navegador.
    new ResizeObserver(() => this.schedule()).observe(document.body);
    addEventListener('resize', () => this.schedule());
  }

  /** Medir obriga o navegador a montar a página: vários avisos no mesmo quadro viram uma medida só. */
  private schedule(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.update();
    });
  }

  private update(): void {
    const stage = document.querySelector<HTMLElement>('[data-stage]');
    const ratio = innerWidth / innerHeight;
    // A mesma faixa do `styles.scss`. O salão em pé tem a sua própria unidade.
    const isUpright = ratio >= 3 / 5 && ratio <= 4 / 5 && stage?.dataset['stage'] !== 'lobby';
    // Entre em pé e deitado, e em telas estreitas, a página pode rolar.
    const isFixed = stage && (isUpright || ratio >= 1);
    const largest = isFixed && isUpright ? LARGEST_UPRIGHT : 1;
    const room = this.socket.room();
    const votes = room?.players.filter(({ vote }) => vote).length ?? 0;
    const subject = [stage?.dataset['stage'], room?.players.length, innerWidth, innerHeight].join();
    // Um voto a mais só ocupa mais espaço: voltar ao tamanho cheio montaria a página de novo à toa.
    if (subject !== this.subject || votes < this.votes) this.set(largest);
    this.subject = subject;
    this.votes = votes;
    if (!isFixed) return this.set(1);
    for (let tries = 0; tries < TRIES && this.fit > SMALLEST; tries++) {
      // O cabeçalho acompanha a coluna: se ele passa da margem, o conteúdo também passou.
      const header = isUpright && stage?.querySelector('.stage-header')?.getBoundingClientRect();
      const extra = Math.max(
        header ? (header.left + header.right - 1) / innerWidth : 0,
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
