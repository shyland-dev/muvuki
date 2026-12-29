import { Injectable, computed, signal } from '@angular/core';

/** Última versão para a qual esta aba recarregou: se não adiantou, ela não tenta de novo sozinha. */
const RELOADED_KEY = 'muvuki.reloaded';
const CHECK_MS = 15 * 60_000;
/** Quem troca de aba toda hora não pergunta ao servidor a cada volta. */
const LEAST_CHECK_MS = 60_000;

/** Versão desta página e a do servidor. Uma página parada descobre que ficou velha e só oferece o botão. */
@Injectable({ providedIn: 'root' })
export class PageVersion {
  private readonly latest = signal<string | null>(null);
  private checkedAt = -Infinity;
  readonly isStale = computed(() => this.isOld(this.latest()));

  constructor() {
    const check = () => {
      if (document.visibilityState === 'visible') void this.check();
    };
    setInterval(check, CHECK_MS);
    document.addEventListener('visibilitychange', check);
  }

  /** Ao entrar na sala. A sessão já está guardada: a página nova volta para o mesmo lugar. */
  follow(version: string | undefined): void {
    if (!version) return;
    let reloaded: string | null;
    try {
      reloaded = sessionStorage.getItem(RELOADED_KEY);
    } catch {
      // Sem armazenamento não há sessão para retomar depois de recarregar: nem o botão aparece.
      return this.latest.set(null);
    }
    this.latest.set(version);
    if (this.isOld(version) && reloaded !== version) this.reload();
  }

  reload(): void {
    try {
      sessionStorage.setItem(RELOADED_KEY, this.latest() ?? '');
    } catch {
      // Fora da sala não há o que perder.
    }
    location.reload();
  }

  private async check(): Promise<void> {
    if (performance.now() - this.checkedAt < LEAST_CHECK_MS) return;
    this.checkedAt = performance.now();
    try {
      const answer = await fetch('/api/health', { cache: 'no-store' });
      if (!answer.ok) return;
      const { version } = (await answer.json()) as { version?: string | null };
      this.latest.set(version ?? null);
    } catch {
      // Sem rede ou no meio da troca: confere na próxima.
    }
  }

  private isOld(version: string | null): boolean {
    const own = document.querySelector<HTMLMetaElement>('meta[name="version"]')?.content;
    return !!version && !!own && own !== version;
  }
}
