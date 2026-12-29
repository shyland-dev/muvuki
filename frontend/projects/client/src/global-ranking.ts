import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RANKING, type OwnProfile, type RankingEntry } from '@muvuki/shared';
import { askApi } from './api';
import { I18n } from './i18n/i18n';
import { deviceKey } from './device-key';

const TOP = 3;

/** Os melhores do mês, de todas as salas, para o fim da partida. */
@Component({
  selector: 'mv-global-ranking',
  template: `
    @let t = i18n.text();
    @if (rows(); as rows) {
      @if (compact()) {
        @if (rows.length) {
          <span>{{ t.globalRanking }}:</span>
        }
      } @else {
        <h2>{{ t.globalRanking }}</h2>
      }
      @for (entry of rows; track entry.name + entry.tag) {
        <span class="entry" [class.me]="!compact() && isMe(entry)">
          <b>{{ t.place(entry.position) }}</b>
          <img alt="" [src]="'avatars/' + entry.avatar + '.svg'" />
          <span class="who">
            {{ entry.name }}
            @if (!compact()) {
              <small>#{{ entry.tag }}</small>
            }
          </span>
          <strong>{{ entry.points }}</strong>
        </span>
      }
      @if (!compact()) {
        @if (!rows.length) {
          <p>{{ t.rankingEmpty }}</p>
        }
        <p>{{ t.rankingHow(rules.beaten, rules.won, rules.perDay) }}</p>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 4);
    }

    :host(.strip) {
      grid-auto-flow: column;
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 8);
    }

    h2,
    p {
      margin-top: 0;
      margin-bottom: 0;
    }

    h2 {
      font-size: calc(var(--shy-responsive-unit) * 13);
      font-weight: 600;
    }

    p {
      color: var(--shy-color-text-muted);
    }

    .entry {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr) auto;
      align-items: center;
      column-gap: calc(var(--shy-responsive-unit) * 4);
    }

    :host(:not(.strip)) .entry {
      padding-top: calc(var(--shy-responsive-unit) * 4);
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: calc(var(--shy-responsive-unit) * 4);
      padding-left: calc(var(--shy-responsive-unit) * 6);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: var(--shy-color-surface);
    }

    :host(.strip) .entry {
      column-gap: calc(var(--shy-responsive-unit) * 2);
    }

    .entry.me {
      box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 1) var(--muvuki-accent-400);
    }

    img {
      width: calc(var(--shy-responsive-unit) * 14);
      height: calc(var(--shy-responsive-unit) * 14);
    }

    .who {
      min-width: 0;
      overflow-wrap: break-word;
    }

    :host(.strip) .who {
      overflow-x: hidden;
      overflow-y: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: calc(var(--shy-responsive-unit) * 70);
    }

    small {
      color: var(--shy-color-text-muted);
      font-size: calc(var(--shy-responsive-unit) * 7);
    }

    strong {
      color: var(--muvuki-accent-text);
    }
  `,
  host: { '[class.strip]': 'compact()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GlobalRanking implements OnInit {
  /** Uma linha só, sem o perfil do aparelho: o rodapé do painel. */
  readonly compact = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  protected readonly rules = RANKING;
  private readonly top = signal<readonly RankingEntry[] | null>(null);
  private readonly own = signal<RankingEntry | null>(null);
  /** Os primeiros e, se a pessoa estiver mais abaixo, a posição dela. */
  protected readonly rows = computed(() => {
    const [top, own] = [this.top(), this.own()];
    return top && own && !top.some((entry) => this.isMe(entry)) ? [...top, own] : top;
  });

  ngOnInit(): void {
    void this.load();
  }

  protected isMe({ name, tag }: RankingEntry): boolean {
    const own = this.own();
    return own?.name === name && own.tag === tag;
  }

  private async load(): Promise<void> {
    try {
      const [{ entries }, { profile }] = await Promise.all([
        askApi<{ entries: RankingEntry[] }>('ranking?period=month'),
        this.compact()
          ? { profile: null }
          : askApi<{ profile: OwnProfile | null }>('profile/own', deviceKey()),
      ]);
      this.own.set(profile?.ranking.month ?? null);
      this.top.set(entries.slice(0, TOP));
    } catch {
      // Sem resposta, o placar da partida continua na tela sem o ranking.
    }
  }
}
