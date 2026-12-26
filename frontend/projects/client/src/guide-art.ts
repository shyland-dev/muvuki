import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type {
  DominoTile,
  RaceCell,
  Sea,
  Avatar,
  ColorCard,
  GameId,
  Hand,
  Stroke,
  SuitCard,
  WordMark,
} from '@muvuki/shared';
import { Arrow } from './arrow';
import { BombIcon } from './bomb-icon';
import { BossFace } from './boss-face';
import { ColorCardFace, Ink, SuitCardFace } from './cards';
import { Drawing } from './drawing';
import { Domino } from './domino-tile';
import { Chest } from './chest';
import { Glyph } from './glyph';
import { TerrainIcon } from './terrain-icon';
import { RaceMark } from './race-mark';
import { SeaMap } from './sea-map';
import { HandIcon } from './hand-icon';
import { Rope } from './rope';
import { I18n } from './i18n/i18n';

/** Um desenho do guia, montado com as peças dos próprios jogos e sem texto a traduzir. */
type Art =
  | { readonly text: string }
  /** Jogadores com um balão cada. `best`: quem se deu bem. */
  | { readonly bubbles: readonly string[]; readonly best?: number }
  | { readonly options: readonly string[]; readonly right?: number }
  | { readonly suits: readonly (SuitCard | null)[] }
  | { readonly cards: readonly ColorCard[] }
  | { readonly inks: readonly number[] }
  | { readonly letters: string; readonly marks: readonly (WordMark | null)[] }
  | { readonly screen: 'wait' | 'go' }
  /** Nome de uma cor pintado com outra. */
  | { readonly word: number; readonly ink: number }
  | { readonly inkOptions: number }
  /** Cartas da Memória. Nula: virada para baixo. */
  | { readonly faces: readonly (Avatar | null)[] }
  | { readonly bomb: true }
  | { readonly boss: true }
  /** Posição do nó, de -100 a 100. */
  | { readonly rope: number }
  | { readonly symbols: readonly number[] }
  | { readonly arrows: readonly number[] }
  | { readonly chest: 'open' | 'closed' }
  | { readonly terrains: readonly number[] }
  | { readonly dominoes: readonly DominoTile[] }
  | { readonly marks: readonly RaceCell[]; readonly race: true }
  | { readonly sea: Sea }
  | { readonly hands: readonly Hand[] }
  /** Ponto do Sintonia, de 0 a 100. */
  | { readonly point: number }
  | { readonly drawing: readonly Stroke[] };

const suit = (rank: number, suit: number): SuitCard => ({ rank, suit });
const card = (value: ColorCard['value'], color: number | null, id = 0): ColorCard => ({
  id,
  value,
  color,
});
const FISH: readonly Stroke[] = [
  {
    color: 2,
    wide: true,
    points: [
      250, 350, 330, 240, 460, 200, 590, 240, 680, 350, 590, 460, 460, 500, 330, 460, 250, 350,
    ],
  },
  { color: 2, wide: true, points: [680, 350, 830, 230, 830, 470, 680, 350] },
  { color: 0, wide: true, points: [380, 310] },
];
const RACE: Art = { bubbles: ['+100', '+150', '+125'], best: 1 };

const ART: Record<GameId, readonly [Art, Art, Art]> = {
  defuse: [{ bomb: true }, { symbols: [3, 5, 7] }, { bubbles: ['?', '!', '...'], best: 1 }],
  tune: [
    { point: 70 },
    { bubbles: ['?', '...', '?'], best: 1 },
    { bubbles: ['+100', '+100', '+125'], best: 2 },
  ],
  house: [
    { bubbles: ['?', '...', '...'], best: 0 },
    { options: ['A', 'B', 'C', 'D'], right: 2 },
    RACE,
  ],
  escape: [
    { symbols: [0, 3, 6] },
    { bubbles: ['4', '+3', '−2'] },
    { options: ['4', '7', '5', '9'], right: 1 },
  ],
  duel: [
    { options: ['54', '56', '63', '58'], right: 1 },
    { bubbles: ['3', '×', '5'], best: 2 },
    { bubbles: ['+100', '+50', '0'], best: 0 },
  ],
  rps: [{ hands: [0, 1, 2] }, { hands: [1, 0] }, { bubbles: ['1', '2', '4'], best: 2 }],
  spies: [{ inks: [0, 0, 3, 1] }, { bubbles: ['?', '!', '!'], best: 0 }, { inks: [0, 0, 0, 0] }],
  ship: [
    { options: ['1', '2', '3', '4'], right: 2 },
    { bubbles: ['!', '!', '!'] },
    { symbols: [7, 4, 7] },
  ],
  domino: [
    {
      dominoes: [
        { a: 3, b: 5 },
        { a: 5, b: 1 },
      ],
    },
    { bubbles: ['+1', '+2', '+3'] },
    { bubbles: ['1', '0', '4'], best: 1 },
  ],
  race: [
    { options: ['1', '2', '3', '4', '5', '6'], right: 4 },
    { bubbles: ['5', '5', '4'], best: 2 },
    { race: true, marks: ['boost', 'trap', 'star', 'swap'] },
  ],
  sumo: [
    { arrows: [0, 1, 1] },
    { faces: ['frog', 'panda'] },
    { bubbles: ['1', '2', '3'], best: 0 },
  ],
  fleet: [
    {
      sea: {
        shots: [],
        ships: [
          { cells: [9, 10, 11], sunk: false },
          { cells: [22, 30], sunk: false },
        ],
        left: 2,
      },
    },
    {
      sea: {
        shots: [
          { cell: 12, hit: false },
          { cell: 19, hit: true },
        ],
        ships: [],
        left: 2,
      },
    },
    {
      sea: {
        shots: [
          { cell: 19, hit: true },
          { cell: 20, hit: true },
        ],
        ships: [{ cells: [19, 20], sunk: true }],
        left: 0,
      },
    },
  ],
  tycoon: [
    { options: ['2', '5'], right: 1 },
    { bubbles: ['80', '-32', '+32'] },
    { bubbles: ['410', '375', '520'], best: 2 },
  ],
  auction: [{ chest: 'closed' }, { bubbles: ['40', '40', '25'], best: 2 }, { chest: 'open' }],
  detective: [
    { faces: ['fox', null, 'frog'] },
    { bubbles: ['?', '!', '?'], best: 1 },
    { options: ['?', '?', '?'], right: 1 },
  ],
  treasure: [{ terrains: [0, 1, 2, 3] }, { symbols: [3, 5, 4] }, { chest: 'open' }],
  maze: [{ arrows: [3, 0, 2, 1] }, { symbols: [3, 3, 3] }, { arrows: [1, 2] }],
  silent: [
    { bubbles: ['12', '47', '30'] },
    { bubbles: ['12', '...', '...'], best: 0 },
    { symbols: [4, 4, 4] },
  ],
  four: [
    { inks: [0, 3, 0, 3] },
    { inks: [3, 3, 3, 3] },
    { bubbles: ['0', '+100', '+50'], best: 1 },
  ],
  conquest: [{ options: ['54', '56', '63', '58'], right: 1 }, { rope: 0 }, { symbols: [3] }],
  tug: [{ rope: 0 }, { options: ['54', '56', '63', '58'], right: 1 }, { rope: -80 }],
  boss: [{ boss: true }, { options: ['54', '56', '63', '58'], right: 1 }, { inkOptions: 0 }],
  guess: [
    { text: '?' },
    { bubbles: ['120', '200', '350'] },
    { bubbles: ['+30', '+145', '0'], best: 1 },
  ],
  quiz: [{ options: ['A', 'B', 'C', 'D'] }, { options: ['A', 'B', 'C', 'D'], right: 2 }, RACE],
  lastcard: [
    { cards: [card('5', 0), card('5', 1), card('8', 1)] },
    { cards: [card('skip', 2), card('reverse', 3), card('draw2', 0), card('wild4', null)] },
    { bubbles: ['3', '0', '5'], best: 1 },
  ],
  blackjack: [
    { suits: [suit(14, 1), suit(13, 0)] },
    { suits: [suit(9, 2), suit(5, 3), suit(6, 0)] },
    { suits: [suit(10, 0), null] },
  ],
  word: [
    { letters: 'PIANO', marks: [null, null, null, null, null] },
    { letters: 'PIANO', marks: [2, 1, 0, 0, 1] },
    { bubbles: ['5', '3', '6'], best: 1 },
  ],
  reflex: [
    { screen: 'wait' },
    { screen: 'go' },
    { bubbles: ['310 ms', '190 ms', '260 ms'], best: 1 },
  ],
  sequence: [
    { inks: [0, 3, 1] },
    { inks: [0, 3, 1, 2] },
    { bubbles: ['+30', 'X', '+55'], best: 2 },
  ],
  math: [{ text: '7 × 8' }, { options: ['54', '56', '63', '58'], right: 1 }, RACE],
  colors: [{ word: 1, ink: 0 }, { inkOptions: 0 }, RACE],
  impostor: [
    { bubbles: ['PIZZA', '?', 'PIZZA'] },
    { bubbles: ['...', '...', '...'] },
    { bubbles: ['+100', '!', '+100'], best: 1 },
  ],
  likely: [
    { text: '“...”' },
    { bubbles: ['?', '?', '?'] },
    { bubbles: ['+100', '0', '+100'], best: 0 },
  ],
  truth: [
    { text: '“...”' },
    { options: ['A', 'B'], right: 0 },
    { bubbles: ['+100', '+200', '−200'], best: 1 },
  ],
  odd: [{ inks: [1, 1, 3, 1] }, { options: ['A', 'B', 'C', 'D'], right: 2 }, RACE],
  rather: [
    { options: ['A', 'B'] },
    { bubbles: ['A', 'B', 'A'] },
    { bubbles: ['+100', '0', '+100'], best: 0 },
  ],
  bluff: [
    { bubbles: ['...', '...', '...'] },
    { options: ['A', 'B', 'C', 'D'], right: 1 },
    { bubbles: ['+50', '+150', '0'], best: 1 },
  ],
  memory: [
    { faces: [null, 'lion', null] },
    { faces: ['lion', 'lion'] },
    { bubbles: ['3', '5', '4'], best: 1 },
  ],
  taps: [{ screen: 'wait' }, { screen: 'go' }, { bubbles: ['61', '84', '72'], best: 1 }],
  draw: [
    { drawing: FISH },
    { bubbles: ['?', '!', '?'], best: 1 },
    { bubbles: ['+100', '+150', '+125'], best: 1 },
  ],
  friends: [
    { bubbles: ['?', '?', '?'] },
    { options: ['A', 'B', 'C'], right: 1 },
    { bubbles: ['+67', '+150', '0'], best: 1 },
  ],
  bomb: [
    { bomb: true },
    { options: ['54', '56', '63', '58'], right: 1 },
    { bubbles: ['0', '+70', '+60'], best: 1 },
  ],
};
const AVATARS: readonly Avatar[] = ['fox', 'panda', 'frog'];

@Component({
  selector: 'mv-guide-art',
  imports: [
    Chest,
    TerrainIcon,
    Domino,
    RaceMark,
    SeaMap,
    Arrow,
    BombIcon,
    BossFace,
    ColorCardFace,
    Drawing,
    Glyph,
    HandIcon,
    Ink,
    Rope,
    SuitCardFace,
  ],
  template: `
    @let art = this.art();
    @if ('drawing' in art) {
      <mv-drawing class="drawing" [strokes]="art.drawing" />
    } @else if ('text' in art) {
      <strong class="text">{{ art.text }}</strong>
    } @else if ('bubbles' in art) {
      @for (bubble of art.bubbles; track $index) {
        <span class="person" [class.best]="art.best === $index">
          <span class="bubble">{{ bubble }}</span>
          <img alt="" [src]="'avatars/' + avatars[$index] + '.svg'" />
        </span>
      }
    } @else if ('options' in art) {
      <span class="options">
        @for (option of art.options; track option) {
          <span class="choice" [class.best]="art.right === $index">{{ option }}</span>
        }
      </span>
    } @else if ('suits' in art) {
      @for (card of art.suits; track $index) {
        <mv-suit-card [card]="card" />
      }
    } @else if ('cards' in art) {
      @for (card of art.cards; track $index) {
        <mv-color-card [card]="card" />
      }
    } @else if ('inks' in art) {
      @for (ink of art.inks; track $index) {
        <mv-ink [ink]="ink" />
      }
    } @else if ('letters' in art) {
      @for (mark of art.marks; track $index) {
        <span class="tile" [class.near]="mark === 1" [class.right]="mark === 2">
          {{ art.letters[$index] }}
        </span>
      }
    } @else if ('screen' in art) {
      <span class="phone" [class.go]="art.screen === 'go'"></span>
    } @else if ('word' in art) {
      <strong class="text" [style.color]="'var(--muvuki-ink-' + art.ink + ')'">
        {{ i18n.inks()[art.word] }}
      </strong>
    } @else if ('faces' in art) {
      @for (face of art.faces; track $index) {
        <span class="tile face" [class.up]="face">
          @if (face) {
            <img alt="" [src]="'avatars/' + face + '.svg'" />
          }
        </span>
      }
    } @else if ('bomb' in art) {
      <mv-bomb />
    } @else if ('symbols' in art) {
      @for (symbol of art.symbols; track symbol) {
        <mv-glyph [symbol]="symbol" />
      }
    } @else if ('arrows' in art) {
      @for (direction of art.arrows; track direction) {
        <mv-arrow [direction]="direction" />
      }
    } @else if ('hands' in art) {
      @for (hand of art.hands; track hand) {
        <mv-hand [hand]="hand" />
      }
    } @else if ('dominoes' in art) {
      @for (tile of art.dominoes; track $index) {
        <mv-domino [tile]="tile" />
      }
    } @else if ('race' in art) {
      @for (kind of art.marks; track kind) {
        <mv-race-mark [kind]="kind" />
      }
    } @else if ('sea' in art) {
      <mv-sea [sea]="art.sea" />
    } @else if ('chest' in art) {
      <mv-chest [open]="art.chest === 'open'" />
    } @else if ('terrains' in art) {
      @for (terrain of art.terrains; track terrain) {
        <mv-terrain class="terrain" [terrain]="terrain" />
      }
    } @else if ('point' in art) {
      <span class="scale"><span class="point" [style.left.%]="art.point"></span></span>
    } @else if ('rope' in art) {
      <mv-rope [value]="art.rope" />
    } @else if ('boss' in art) {
      <mv-boss />
    } @else {
      <span class="options">
        @for (ink of i18n.inks(); track $index) {
          <span class="choice" [class.best]="art.inkOptions === $index">{{ ink }}</span>
        }
      </span>
    }
  `,
  styles: `
    mv-rope {
      width: calc(var(--muvuki-art-unit) * 90);
    }

    .drawing {
      width: calc(var(--shy-responsive-unit) * 60);
      height: calc(var(--shy-responsive-unit) * 42);
    }

    /* Tudo em função de --muvuki-art-unit: a TV e o celular só mudam o tamanho dela. */
    :host {
      --muvuki-card-width: calc(var(--muvuki-art-unit) * 24);
      --muvuki-bomb-size: calc(var(--muvuki-art-unit) * 46);
      --muvuki-boss-size: calc(var(--muvuki-art-unit) * 54);
      --muvuki-hand-size: calc(var(--muvuki-art-unit) * 34);
      --muvuki-domino-size: calc(var(--muvuki-art-unit) * 28);
      --muvuki-mark-size: calc(var(--muvuki-art-unit) * 24);
      --muvuki-cell-size: calc(var(--muvuki-art-unit) * 7.5);
      --muvuki-chest-size: calc(var(--muvuki-art-unit) * 50);
      --muvuki-arrow-size: calc(var(--muvuki-art-unit) * 26);
      --muvuki-glyph-size: calc(var(--muvuki-art-unit) * 32);
      --muvuki-ink-size: calc(var(--muvuki-art-unit) * 20);

      display: grid;
      grid-auto-flow: column;
      align-content: center;
      align-items: center;
      justify-content: center;
      column-gap: calc(var(--muvuki-art-unit) * 4);
      box-sizing: border-box;
      height: calc(var(--muvuki-art-unit) * 56);
      font-size: calc(var(--muvuki-art-unit) * 9);
      font-weight: 700;
      text-align: center;
    }

    .text {
      color: var(--muvuki-accent-400);
      font-size: calc(var(--muvuki-art-unit) * 26);
      line-height: 1;
    }

    .person {
      display: grid;
      justify-items: center;
      row-gap: calc(var(--muvuki-art-unit) * 3);

      img {
        width: calc(var(--muvuki-art-unit) * 22);
        height: calc(var(--muvuki-art-unit) * 22);
      }
    }

    .bubble,
    .choice {
      min-width: calc(var(--muvuki-art-unit) * 26);
      box-sizing: border-box;
      padding-top: calc(var(--muvuki-art-unit) * 3);
      padding-right: calc(var(--muvuki-art-unit) * 3);
      padding-bottom: calc(var(--muvuki-art-unit) * 3);
      padding-left: calc(var(--muvuki-art-unit) * 3);
      border-top-left-radius: calc(var(--muvuki-art-unit) * 4);
      border-top-right-radius: calc(var(--muvuki-art-unit) * 4);
      border-bottom-right-radius: calc(var(--muvuki-art-unit) * 4);
      border-bottom-left-radius: calc(var(--muvuki-art-unit) * 4);
      background-color: var(--shy-neutral-700);
      white-space: nowrap;
    }

    .best .bubble,
    .choice.best,
    .go {
      background-color: var(--muvuki-accent-400);
      color: var(--muvuki-on-accent);
    }

    .options {
      display: grid;
      grid-template-columns: 1fr 1fr;
      row-gap: calc(var(--muvuki-art-unit) * 4);
      column-gap: calc(var(--muvuki-art-unit) * 4);
    }

    .choice {
      min-width: calc(var(--muvuki-art-unit) * 40);
    }

    .tile {
      display: grid;
      align-content: center;
      width: calc(var(--muvuki-art-unit) * 18);
      height: calc(var(--muvuki-art-unit) * 18);
      border-top-left-radius: calc(var(--muvuki-art-unit) * 3);
      border-top-right-radius: calc(var(--muvuki-art-unit) * 3);
      border-bottom-right-radius: calc(var(--muvuki-art-unit) * 3);
      border-bottom-left-radius: calc(var(--muvuki-art-unit) * 3);
      background-color: var(--shy-neutral-600);
      font-size: calc(var(--muvuki-art-unit) * 11);
    }

    .terrain {
      --muvuki-cell-size: calc(var(--muvuki-art-unit) * 26);
    }

    .scale {
      position: relative;
      width: calc(var(--muvuki-art-unit) * 120);
      height: calc(var(--muvuki-art-unit) * 16);
      border-top-left-radius: calc(var(--muvuki-art-unit) * 5);
      border-top-right-radius: calc(var(--muvuki-art-unit) * 5);
      border-bottom-right-radius: calc(var(--muvuki-art-unit) * 5);
      border-bottom-left-radius: calc(var(--muvuki-art-unit) * 5);
      background-image: linear-gradient(to right, var(--muvuki-ink-1), var(--muvuki-ink-0));
    }

    .point {
      position: absolute;
      top: calc(var(--muvuki-art-unit) * -6);
      width: calc(var(--muvuki-art-unit) * 8);
      height: calc(var(--muvuki-art-unit) * 28);
      background-color: var(--muvuki-accent-400);
    }

    .face {
      justify-content: center;
      width: calc(var(--muvuki-art-unit) * 30);
      height: calc(var(--muvuki-art-unit) * 30);
      background-color: var(--shy-primary-700);

      img {
        width: calc(var(--muvuki-art-unit) * 22);
        height: calc(var(--muvuki-art-unit) * 22);
      }
    }

    .up {
      background-color: white;
    }

    .near {
      background-color: var(--muvuki-ink-3);
      color: var(--muvuki-on-player);
    }

    .right {
      background-color: var(--muvuki-ink-2);
      color: var(--muvuki-on-player);
    }

    .phone {
      width: calc(var(--muvuki-art-unit) * 28);
      height: calc(var(--muvuki-art-unit) * 50);
      border-top-left-radius: calc(var(--muvuki-art-unit) * 5);
      border-top-right-radius: calc(var(--muvuki-art-unit) * 5);
      border-bottom-right-radius: calc(var(--muvuki-art-unit) * 5);
      border-bottom-left-radius: calc(var(--muvuki-art-unit) * 5);
      background-color: var(--shy-primary-900);
      box-shadow: inset 0 0 0 calc(var(--muvuki-art-unit) * 2) var(--shy-neutral-400);
    }

    .phone.go {
      background-color: var(--muvuki-accent-400);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideArt {
  readonly gameId = input.required<GameId>();
  readonly step = input.required<number>();
  protected readonly i18n = inject(I18n);
  protected readonly avatars = AVATARS;
  protected readonly art = computed(() => ART[this.gameId()][this.step()]!);
}
