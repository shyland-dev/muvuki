import { ChangeDetectionStrategy, Component } from '@angular/core';

/** O servidor marca a versão publicada na página. No `ng serve` não há versão. */
const RELEASE = document.querySelector<HTMLMetaElement>('meta[name="release"]')?.content ?? '';

/** Símbolo, nome e versão. A altura do nome é `--muvuki-logo-size` e a da versão, `--muvuki-release-size`. */
@Component({
  selector: 'mv-logo',
  template: `<img alt="" src="logo.svg" /><span
      >Muvuki<small>{{ release }}</small></span
    >`,
  styles: `
    :host {
      display: inline-grid;
      grid-auto-flow: column;
      align-items: center;
      column-gap: calc(var(--muvuki-logo-size) * 0.22);
      color: var(--shy-color-primary-text);
      font-size: var(--muvuki-logo-size);
      font-weight: 700;
      line-height: 1.1;
      vertical-align: middle;
      white-space: nowrap;
    }

    small {
      margin-left: calc(var(--shy-responsive-unit) * 3);
      color: var(--shy-color-text-muted);
      font-size: var(--muvuki-release-size, calc(var(--shy-responsive-unit) * 9));
      font-weight: 500;
    }

    img {
      width: calc(var(--muvuki-logo-size) * 1.1);
      height: calc(var(--muvuki-logo-size) * 1.1);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  protected readonly release = RELEASE;
}
