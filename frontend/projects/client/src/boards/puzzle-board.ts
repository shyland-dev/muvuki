import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import type { PuzzleView } from '@muvuki/shared';
import { PathBoard } from './path-board';
import { QueensBoard } from './queens-board';
import { SunsBoard } from './suns-board';

/** O tabuleiro de qualquer quebra-cabeça, com o que `cells` trouxer nele. */
@Component({
  selector: 'mv-puzzle-board',
  imports: [PathBoard, QueensBoard, SunsBoard],
  template: `
    @let view = game();
    @switch (view.id) {
      @case ('queens') {
        <mv-queens-board
          [size]="view.size"
          [regions]="view.regions"
          [queens]="cells()"
          [marks]="marks()"
          [wrong]="wrong()"
          [playable]="playable()"
          (pick)="pick.emit($event)"
        />
      }
      @case ('suns') {
        <mv-suns-board
          [size]="view.size"
          [given]="view.given"
          [signs]="view.signs"
          [cells]="cells()"
          [wrong]="wrong()"
          [playable]="playable()"
          (pick)="pick.emit($event)"
        />
      }
      @case ('path') {
        <mv-path-board [size]="view.size" [numbers]="view.numbers" [path]="cells()" />
      }
    }
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuzzleBoard {
  readonly game = input.required<PuzzleView>();
  readonly cells = input<readonly number[]>([]);
  readonly marks = input<readonly number[]>([]);
  readonly wrong = input<readonly number[]>([]);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
}
