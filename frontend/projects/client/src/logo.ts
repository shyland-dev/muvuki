import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Símbolo e nome. A altura do nome é `--muvuki-logo-size`. */
@Component({
  selector: 'mv-logo',
  template: `<img alt="" src="logo.svg" /><span>Muvuki</span>`,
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
    }

    img {
      width: calc(var(--muvuki-logo-size) * 1.1);
      height: calc(var(--muvuki-logo-size) * 1.1);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {}
