import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import type { PuzzleView } from '@muvuki/shared';
import { CodeRow } from './code-row';
import { FlasksBoard } from './flasks-board';
import { PathBoard } from './path-board';
import { PipesBoard } from './pipes-board';
import { QueensBoard } from './queens-board';
import { SlideBoard } from './slide-board';
import { SudokuBoard } from './sudoku-board';
import { SunsBoard } from './suns-board';

/** O tabuleiro de qualquer quebra-cabeça, com o que `cells` trouxer nele. */
@Component({
  selector: 'mv-puzzle-board',
  imports: [
    CodeRow,
    FlasksBoard,
    PathBoard,
    PipesBoard,
    QueensBoard,
    SlideBoard,
    SudokuBoard,
    SunsBoard,
  ],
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
      @case ('sudoku') {
        <mv-sudoku-board
          [given]="view.given"
          [cells]="cells()"
          [columns]="view.size"
          [wrong]="wrong()"
          [selected]="selected()"
          [playable]="playable()"
          (pick)="pick.emit($event)"
        />
      }
      @case ('slide') {
        <mv-slide-board
          [size]="view.size"
          [tiles]="cells().length ? cells() : view.given"
          [playable]="playable()"
          (pick)="pick.emit($event)"
        />
      }
      @case ('pipes') {
        <mv-pipes-board
          [size]="view.size"
          [pipes]="view.pipes"
          [turns]="cells()"
          [playable]="playable()"
          (pick)="pick.emit($event)"
        />
      }
      @case ('flasks') {
        <mv-flasks-board
          [cells]="cells().length ? cells() : view.given"
          [selected]="selected()"
          [playable]="playable()"
          (pick)="pick.emit($event)"
        />
      }
      @case ('code') {
        <mv-code-row [values]="cells()" [size]="view.size" />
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
  /** A casa escolhida no Sudoku ou o frasco que vai despejar. */
  readonly selected = input<number | null>(null);
  readonly playable = input(false, { transform: booleanAttribute });
  readonly pick = output<number>();
}
