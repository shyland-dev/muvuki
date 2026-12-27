import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, Logo, adoptKey, buildQr, deviceKey, isKey } from '@muvuki/client';
import {
  RANKING,
  RANKING_PERIODS,
  type OwnProfile,
  type RankingEntry,
  type RankingPeriod,
} from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { savePerson } from '../join/person';

/** Depois do `#`, a chave não sai do navegador: nem o servidor nem a prévia do link a recebem. */
const LINK_KEY = '#key=';

async function ask<T>(path: string, key?: string): Promise<T> {
  const answer = await fetch(`/api/${path}`, {
    cache: 'no-store',
    ...(key && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    }),
  });
  if (!answer.ok) throw new Error(String(answer.status));
  return (await answer.json()) as T;
}

/** Ranking de todas as salas e o perfil deste aparelho: levar para outro ou apagar. */
@Component({
  selector: 'app-ranking',
  imports: [ButtonComponent, Logo, RouterLink],
  templateUrl: './ranking.html',
  styleUrl: './ranking.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RankingPage {
  protected readonly i18n = inject(I18n);
  protected readonly periods = RANKING_PERIODS;
  protected readonly rules = RANKING;
  protected readonly period = signal<RankingPeriod>('month');
  /** Nulo até a primeira resposta. */
  protected readonly entries = signal<readonly RankingEntry[] | null>(null);
  protected readonly own = signal<OwnProfile | null>(null);
  protected readonly isOffline = signal(false);
  /** Perfil que chegou por um link de outro aparelho, esperando a confirmação. */
  protected readonly offer = signal<{ readonly key: string; readonly profile: OwnProfile } | null>(
    null,
  );
  protected readonly isBadLink = signal(false);
  protected readonly isLinkOpen = signal(false);
  protected readonly isDeleting = signal(false);
  protected readonly copied = signal(false);
  private readonly link = computed(
    () => `${location.origin}/play/ranking${LINK_KEY}${this.own() ? deviceKey() : ''}`,
  );
  protected readonly qr = computed(() => buildQr(this.link()));
  protected readonly ownEntry = computed(() => this.own()?.ranking[this.period()] ?? null);

  constructor() {
    void this.load();
    void this.loadOwn();
    this.readLink();
    // Quem abre o link com o ranking já aberto não recarrega a página.
    const onHash = () => this.readLink();
    addEventListener('hashchange', onHash);
    inject(DestroyRef).onDestroy(() => removeEventListener('hashchange', onHash));
  }

  protected isMe({ name, tag }: RankingEntry): boolean {
    const own = this.own();
    return own?.tag === tag && own.name === name;
  }

  protected show(period: RankingPeriod): void {
    this.period.set(period);
    this.entries.set(null);
    void this.load();
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.link());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2_500);
    } catch {
      // Sem permissão para copiar: o QR Code continua na tela.
    }
  }

  protected async accept(): Promise<void> {
    const { key, profile } = this.offer()!;
    adoptKey(key);
    savePerson(profile);
    this.offer.set(null);
    await this.loadOwn();
  }

  protected async remove(): Promise<void> {
    try {
      await ask('profile/delete', deviceKey());
      this.isDeleting.set(false);
      this.isLinkOpen.set(false);
      this.own.set(null);
      await this.load();
    } catch {
      this.isOffline.set(true);
    }
  }

  private readLink(): void {
    if (!location.hash.startsWith(LINK_KEY)) return;
    const key = location.hash.slice(LINK_KEY.length);
    // O segredo não fica na barra de endereço nem no histórico.
    history.replaceState(history.state, '', location.pathname);
    void this.receive(key);
  }

  private async load(): Promise<void> {
    const period = this.period();
    try {
      const { entries } = await ask<{ entries: RankingEntry[] }>(`ranking?period=${period}`);
      // A resposta pode chegar depois de a pessoa trocar de aba.
      if (period === this.period()) this.entries.set(entries);
      this.isOffline.set(false);
    } catch {
      this.isOffline.set(true);
    }
  }

  private async loadOwn(): Promise<void> {
    try {
      this.own.set((await ask<{ profile: OwnProfile | null }>('profile/own', deviceKey())).profile);
    } catch {
      this.isOffline.set(true);
    }
  }

  private async receive(key: string): Promise<void> {
    this.isBadLink.set(false);
    if (key === deviceKey()) return;
    try {
      const { profile } = isKey(key)
        ? await ask<{ profile: OwnProfile | null }>('profile/own', key)
        : { profile: null };
      if (profile) this.offer.set({ key, profile });
      else this.isBadLink.set(true);
    } catch {
      this.isOffline.set(true);
    }
  }
}
