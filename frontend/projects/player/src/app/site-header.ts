import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, Logo, SITE_PAGES, type SitePage } from '@muvuki/client';

/** O topo das páginas de fora das salas: o nome leva ao início, e o menu, de uma para a outra. */
@Component({
  selector: 'app-site-header',
  imports: [Logo, RouterLink],
  template: `
    @let t = i18n.text();
    <h1>
      <!-- O início é outra página, fora deste app. -->
      <a class="home keep-motion" href="/" data-testid="home" [attr.aria-label]="t.goHome"
        ><mv-logo
      /></a>
    </h1>
    <nav [attr.aria-label]="t.menu">
      @for (page of pages(); track page.id) {
        <a
          class="keep-motion"
          [routerLink]="page.link"
          [attr.data-testid]="'nav-' + page.id"
          [attr.aria-current]="page.id === active() ? 'page' : null"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="page.icon" /></svg>
          {{ page.label }}
        </a>
      }
    </nav>
  `,
  styles: `
    :host {
      --muvuki-logo-size: calc(var(--shy-responsive-unit) * 24);

      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 8);
      justify-items: center;
    }

    h1 {
      margin-top: 0;
      margin-bottom: 0;
    }

    .home {
      text-decoration-line: none;
    }

    nav {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      column-gap: calc(var(--shy-responsive-unit) * 2);
      box-sizing: border-box;
      width: 100%;
      max-width: calc(var(--shy-responsive-unit) * 260);
      padding-top: calc(var(--shy-responsive-unit) * 2);
      padding-right: calc(var(--shy-responsive-unit) * 2);
      padding-bottom: calc(var(--shy-responsive-unit) * 2);
      padding-left: calc(var(--shy-responsive-unit) * 2);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 8);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 8);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 8);
      background-color: var(--shy-color-surface);
    }

    nav a {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 2);
      justify-items: center;
      padding-top: calc(var(--shy-responsive-unit) * 5);
      padding-bottom: calc(var(--shy-responsive-unit) * 5);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
      color: var(--shy-color-text-muted);
      font-size: calc(var(--shy-responsive-unit) * 8);
      font-weight: 600;
      text-decoration-line: none;
    }

    nav a {
      transition-property: color, background-color;
      transition-duration: 450ms;
    }

    .home {
      transition-property: opacity;
      transition-duration: 450ms;
    }

    @media (hover: hover) {
      nav a:not([aria-current]):hover {
        background-color: var(--shy-color-primary-soft);
        color: var(--shy-color-text);
      }

      .home:hover {
        opacity: 0.8;
      }
    }

    nav a[aria-current] {
      background-color: var(--muvuki-accent-400);
      color: var(--muvuki-on-accent);
    }

    svg {
      width: calc(var(--shy-responsive-unit) * 12);
      height: calc(var(--shy-responsive-unit) * 12);
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    /* Deitado ou em telas largas, o nome e o menu dividem a mesma linha. */
    @media (min-aspect-ratio: 1/1) {
      :host {
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
        column-gap: calc(var(--shy-responsive-unit) * 12);
        justify-items: end;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHeader {
  readonly active = input.required<SitePage>();
  protected readonly i18n = inject(I18n);
  protected readonly pages = computed(() =>
    SITE_PAGES.map((page) => ({ ...page, label: this.i18n.text().pages[page.id] })),
  );
}
