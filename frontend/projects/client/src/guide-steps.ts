import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { GAMES, type GameId } from '@muvuki/shared';
import { ART, GuideArt } from './guide-art';
import { SCENES } from './guide-scenes';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

const PAGE_SIZE = 3;
const PAGE_MS = 9_000;

/**
 * Como jogar: três passos ilustrados e exemplos do que pode acontecer. `--muvuki-guide-columns` põe os quadros
 * lado a lado. Com `paged`, para o painel, as páginas ocupam o mesmo lugar e se alternam sozinhas.
 */
@Component({
  selector: 'mv-guide-steps',
  imports: [GuideArt],
  template: `
    <!-- No painel falta altura: a página, as regras e as bolinhas dividem uma linha. -->
    <p class="rules">
      @if (paged()) {
        <strong>{{ current() ? i18n.text().examples : i18n.text().howToPlay }}</strong>
      }
      <span>{{ rules() }}</span>
      @if (paged()) {
        <span class="dots" aria-hidden="true">
          @for (page of pages(); track $index) {
            <span [class.current]="$index === current()"></span>
          }
        </span>
      }
    </p>
    <div class="pages" [class.paged]="paged()">
      @for (page of pages(); track $index) {
        <section class="page" [class.hidden]="paged() && $index !== current()">
          @if (page.isExample && !paged()) {
            <h2>{{ i18n.text().examples }}</h2>
          }
          <ol>
            @for (item of page.items; track $index) {
              <li [class.yes]="item.ok === true" [class.no]="item.ok === false">
                @if (item.ok !== undefined) {
                  <svg class="verdict" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="12" />
                    <path
                      [attr.d]="
                        item.ok ? 'M6 12.5L10.5 17L18 8' : 'M7.5 7.5L16.5 16.5M16.5 7.5L7.5 16.5'
                      "
                    />
                  </svg>
                }
                <mv-guide-art [pieces]="item.art" />
                <p>
                  @if (!page.isExample) {
                    <strong>{{ $index + 1 }}.</strong>
                  }
                  {{ item.text }}
                </p>
              </li>
            }
          </ol>
        </section>
      }
    </div>
  `,
  styles: `
    .rules {
      display: grid;
      grid-auto-flow: column;
      align-items: center;
      justify-content: center;
      column-gap: calc(var(--shy-responsive-unit) * 8);
      margin-bottom: calc(var(--shy-responsive-unit) * 6);
      color: var(--shy-color-text-muted);
      text-align: center;
    }

    .pages {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 10);
    }

    .paged .page {
      grid-row-start: 1;
      grid-column-start: 1;
      display: grid;
    }

    /* Escondida, a página ainda ocupa espaço: a altura não muda na troca. */
    .hidden {
      visibility: hidden;
    }

    h2 {
      margin-bottom: calc(var(--shy-responsive-unit) * 4);
      color: var(--muvuki-accent-text);
      font-size: calc(var(--shy-responsive-unit) * 12);
      text-align: center;
    }

    ol {
      display: grid;
      grid-template-columns: var(--muvuki-guide-columns, 1fr);
      row-gap: calc(var(--shy-responsive-unit) * 6);
      column-gap: calc(var(--shy-responsive-unit) * 8);
      margin-top: 0;
      margin-bottom: 0;
      padding-left: 0;
      list-style-type: none;
    }

    li {
      animation-name: muvuki-rise;
      animation-duration: 450ms;
      animation-fill-mode: backwards;
      position: relative;
      padding-top: calc(var(--shy-responsive-unit) * 6);
      padding-right: calc(var(--shy-responsive-unit) * 8);
      padding-bottom: calc(var(--shy-responsive-unit) * 6);
      padding-left: calc(var(--shy-responsive-unit) * 8);
      border-top-width: calc(var(--shy-responsive-unit) * 1);
      border-right-width: calc(var(--shy-responsive-unit) * 1);
      border-bottom-width: calc(var(--shy-responsive-unit) * 1);
      border-left-width: calc(var(--shy-responsive-unit) * 1);
      border-top-style: solid;
      border-right-style: solid;
      border-bottom-style: solid;
      border-left-style: solid;
      border-top-color: transparent;
      border-right-color: transparent;
      border-bottom-color: transparent;
      border-left-color: transparent;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 7);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 7);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 7);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 7);
      background-color: var(--shy-color-surface);
      text-align: center;
    }

    /* Sem isto, a página escondida gastaria a animação de entrada antes de aparecer. */
    .hidden li {
      animation-name: none;
    }

    li:nth-child(2) {
      animation-delay: 250ms;
    }

    li:nth-child(3) {
      animation-delay: 500ms;
    }

    .yes {
      border-top-color: var(--muvuki-ink-2);
      border-right-color: var(--muvuki-ink-2);
      border-bottom-color: var(--muvuki-ink-2);
      border-left-color: var(--muvuki-ink-2);
    }

    .no {
      border-top-color: var(--muvuki-ink-0);
      border-right-color: var(--muvuki-ink-0);
      border-bottom-color: var(--muvuki-ink-0);
      border-left-color: var(--muvuki-ink-0);
    }

    .verdict {
      position: absolute;
      top: calc(var(--shy-responsive-unit) * 4);
      left: calc(var(--shy-responsive-unit) * 4);
      width: calc(var(--shy-responsive-unit) * 12);
      height: calc(var(--shy-responsive-unit) * 12);
      fill: var(--muvuki-ink-2);

      path {
        fill: none;
        stroke: var(--shy-neutral-950);
        stroke-width: 3;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
    }

    .no .verdict {
      fill: var(--muvuki-ink-0);
    }

    strong {
      color: var(--muvuki-accent-text);
    }

    .dots {
      display: grid;
      grid-auto-flow: column;
      justify-content: center;
      column-gap: calc(var(--shy-responsive-unit) * 4);

      span {
        width: calc(var(--shy-responsive-unit) * 4);
        height: calc(var(--shy-responsive-unit) * 4);
        border-top-left-radius: 50%;
        border-top-right-radius: 50%;
        border-bottom-right-radius: 50%;
        border-bottom-left-radius: 50%;
        background-color: var(--shy-color-border-strong);
      }

      .current {
        background-color: var(--muvuki-accent-400);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideSteps {
  readonly gameId = input.required<GameId>();
  readonly paged = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly turn = signal(0);
  protected readonly current = computed(() => this.turn() % this.pages().length);
  protected readonly pages = computed(() => {
    const id = this.gameId();
    const steps = this.i18n
      .text()
      .guides[id].map((text, step) => ({ art: [ART[id][step]!], text, ok: undefined }));
    const scenes = SCENES[id].map(({ art, text, ok }) => ({
      art,
      text: text[this.i18n.language()],
      ok,
    }));
    const size = this.paged() ? PAGE_SIZE : scenes.length;
    return [
      { isExample: false, items: steps },
      ...Array.from({ length: Math.ceil(scenes.length / size) }, (_, page) => ({
        isExample: true,
        items: scenes.slice(page * size, (page + 1) * size),
      })),
    ];
  });
  /** Rodadas e tempo em vigor, com os ajustes do dono. */
  protected readonly rules = computed(() => {
    const id = this.gameId();
    const { rules } = GAMES.find((game) => game.id === id)!;
    const changed = this.socket.room()?.settings.rules[id];
    const t = this.i18n.text();
    const rounds = changed?.rounds ?? rules.rounds?.[0];
    const seconds = changed?.seconds ?? rules.seconds?.[0];
    return [rounds && t.roundCount(rounds), seconds && `${t.rules.seconds}: ${seconds} s`]
      .filter(Boolean)
      .join(' · ');
  });

  constructor() {
    effect(() => {
      this.gameId();
      this.turn.set(0);
    });
    const timer = setInterval(() => this.turn.update((turn) => turn + 1), PAGE_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
