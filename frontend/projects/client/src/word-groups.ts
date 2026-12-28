import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { WordGroup } from '@muvuki/shared';

/** Grupos já descobertos do Quatro Grupos, um por linha e com a cor de cada um. */
@Component({
  selector: 'mv-word-groups',
  template: `
    @for (group of groups(); track group.group) {
      <div [style.background-color]="'var(--muvuki-ink-' + group.group + ')'">
        <strong>{{ group.name }}</strong>
        <span>{{ listOf(group) }}</span>
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 4);
      width: 100%;
    }
    div {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 1);
      padding-top: calc(var(--shy-responsive-unit) * 5);
      padding-right: calc(var(--shy-responsive-unit) * 5);
      padding-bottom: calc(var(--shy-responsive-unit) * 5);
      padding-left: calc(var(--shy-responsive-unit) * 5);
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      color: var(--muvuki-on-player);
      line-height: 1.2;
      text-align: center;
      animation-name: muvuki-pop;
      animation-duration: 400ms;
      animation-fill-mode: backwards;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordGroups {
  readonly groups = input.required<readonly WordGroup[]>();
  readonly words = input.required<readonly string[]>();

  protected listOf({ cells }: WordGroup): string {
    return cells.map((cell) => this.words()[cell]).join(' · ');
  }
}
