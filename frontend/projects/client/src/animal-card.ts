import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { ANIMALS, LANGUAGES, type Language } from '@muvuki/shared';
import { I18n } from './i18n/i18n';

type Kind = 'land' | 'sea' | 'air' | 'scales';

/** Português, inglês, espanhol e o tipo de bicho, na ordem de `ANIMALS`. */
const NAMES: readonly (readonly [string, string, string, Kind])[] = [
  ['Elefante', 'Elephant', 'Elefante', 'land'],
  ['Leão', 'Lion', 'León', 'land'],
  ['Tigre', 'Tiger', 'Tigre', 'land'],
  ['Guepardo', 'Cheetah', 'Guepardo', 'land'],
  ['Onça-pintada', 'Jaguar', 'Jaguar', 'land'],
  ['Girafa', 'Giraffe', 'Jirafa', 'land'],
  ['Hipopótamo', 'Hippo', 'Hipopótamo', 'land'],
  ['Rinoceronte', 'Rhino', 'Rinoceronte', 'land'],
  ['Urso-polar', 'Polar bear', 'Oso polar', 'land'],
  ['Urso-pardo', 'Brown bear', 'Oso pardo', 'land'],
  ['Panda', 'Panda', 'Panda', 'land'],
  ['Gorila', 'Gorilla', 'Gorila', 'land'],
  ['Coala', 'Koala', 'Koala', 'land'],
  ['Canguru', 'Kangaroo', 'Canguro', 'land'],
  ['Lobo', 'Wolf', 'Lobo', 'land'],
  ['Raposa', 'Fox', 'Zorro', 'land'],
  ['Cavalo', 'Horse', 'Caballo', 'land'],
  ['Zebra', 'Zebra', 'Cebra', 'land'],
  ['Camelo', 'Camel', 'Camello', 'land'],
  ['Capivara', 'Capybara', 'Carpincho', 'land'],
  ['Preguiça', 'Sloth', 'Perezoso', 'land'],
  ['Tamanduá', 'Anteater', 'Oso hormiguero', 'land'],
  ['Gato', 'Cat', 'Gato', 'land'],
  ['Lebre', 'Hare', 'Liebre', 'land'],
  ['Baleia-azul', 'Blue whale', 'Ballena azul', 'sea'],
  ['Orca', 'Orca', 'Orca', 'sea'],
  ['Golfinho', 'Dolphin', 'Delfín', 'sea'],
  ['Tubarão-branco', 'White shark', 'Tiburón blanco', 'sea'],
  ['Polvo-gigante', 'Giant octopus', 'Pulpo gigante', 'sea'],
  ['Tartaruga-marinha', 'Sea turtle', 'Tortuga marina', 'sea'],
  ['Tartaruga-gigante', 'Giant tortoise', 'Tortuga gigante', 'scales'],
  ['Crocodilo', 'Crocodile', 'Cocodrilo', 'scales'],
  ['Dragão-de-komodo', 'Komodo dragon', 'Dragón de Komodo', 'scales'],
  ['Sucuri', 'Anaconda', 'Anaconda', 'scales'],
  ['Avestruz', 'Ostrich', 'Avestruz', 'air'],
  ['Pinguim', 'Penguin', 'Pingüino', 'air'],
  ['Harpia', 'Harpy eagle', 'Águila harpía', 'air'],
  ['Falcão', 'Falcon', 'Halcón', 'air'],
  ['Flamingo', 'Flamingo', 'Flamenco', 'air'],
  ['Arara', 'Macaw', 'Guacamayo', 'air'],
];

const COLORS: Record<Kind, string> = {
  land: '#9a3f0a',
  sea: '#0b5e8c',
  air: '#6a3fb5',
  scales: '#2c6b2a',
};
/** Pata, peixe, pássaro e cobra: a fonte das TVs não tem os emojis. */
const SIGNS: Record<Kind, string> = {
  land: 'M12 12C8 12 6 15 6 18C6 21 9 21 12 20C15 21 18 21 18 18C18 15 16 12 12 12ZM5 8A2 2.5 0 1 0 5 13A2 2.5 0 1 0 5 8ZM9 3A2 2.7 0 1 0 9 9A2 2.7 0 1 0 9 3ZM15 3A2 2.7 0 1 0 15 9A2 2.7 0 1 0 15 3ZM19 8A2 2.5 0 1 0 19 13A2 2.5 0 1 0 19 8Z',
  sea: 'M2 12C6 5 13 5 17 11L22 6V18L17 13C13 19 6 19 2 12ZM7 9.500A1.3 1.3 0 1 0 7 12.100A1.3 1.3 0 1 0 7 9.500Z',
  air: 'M2 7C6 6 9 8 12 13C15 8 18 6 22 7C19 9 18 12 16 15C14 18 10 18 8 15C6 12 5 9 2 7Z',
  scales:
    'M4 18C4 14 9 14 9 10C9 8 6 8 6 6C6 3 13 3 13 9C13 13 8 14 8 17C8 19 13 19 14 16C15 12 21 12 21 17V19H18V17C18 15 17 15 17 17C16 23 4 23 4 18Z',
};

export const animalName = (animal: number, language: Language) =>
  NAMES[animal]![LANGUAGES.indexOf(language)]!;

/** O número de um atributo com a unidade. O tamanho sai em metros. */
export function animalValue(
  animal: number,
  stat: number,
  language: Language,
  units: readonly string[],
): string {
  const value = ANIMALS[animal]![stat]!;
  const shown = (stat === 3 ? value / 100 : value).toLocaleString(language);
  return `${shown} ${units[stat]}`;
}

/** Uma carta do Trunfo Animal. `stat`: a linha em jogo. A largura vem de quem usa. */
@Component({
  selector: 'mv-animal-card',
  template: `
    @let t = i18n.text();
    <span class="top" [style.background-color]="color()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="sign()" /></svg>
      <strong>{{ name() }}</strong>
    </span>
    @for (value of values(); track $index) {
      @if (!only() || $index === stat()) {
        <span class="line" [class.lit]="$index === stat()">
          <span>{{ t.trumpsStats[$index] }}</span>
          <strong>{{ value }}</strong>
        </span>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      align-content: start;
      box-sizing: border-box;
      width: 100%;
      overflow-x: hidden;
      overflow-y: hidden;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      background-color: #fdf8fc;
      color: var(--muvuki-outline);
      font-size: var(--muvuki-animal-text, calc(var(--shy-responsive-unit) * 7));
      line-height: 1.3;
      text-align: left;
    }
    .top {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      column-gap: calc(var(--shy-responsive-unit) * 3);
      align-items: center;
      padding-top: var(--muvuki-animal-top, calc(var(--shy-responsive-unit) * 3));
      padding-right: calc(var(--shy-responsive-unit) * 4);
      padding-bottom: var(--muvuki-animal-top, calc(var(--shy-responsive-unit) * 3));
      padding-left: calc(var(--shy-responsive-unit) * 4);
      color: #ffffff;
      font-size: 112%;
    }
    svg {
      display: block;
      width: calc(var(--shy-responsive-unit) * 13);
      height: calc(var(--shy-responsive-unit) * 13);
      fill: currentColor;
    }
    .line {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      column-gap: calc(var(--shy-responsive-unit) * 2);
      padding-top: var(--muvuki-animal-line, calc(var(--shy-responsive-unit) * 1.5));
      padding-right: calc(var(--shy-responsive-unit) * 4);
      padding-bottom: var(--muvuki-animal-line, calc(var(--shy-responsive-unit) * 1.5));
      padding-left: calc(var(--shy-responsive-unit) * 4);
    }
    .lit {
      background-color: var(--muvuki-ink-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnimalCard {
  readonly animal = input.required<number>();
  readonly stat = input<number | null>(null);
  /** Só a linha em jogo. */
  readonly only = input(false, { transform: booleanAttribute });
  protected readonly i18n = inject(I18n);
  private readonly kind = computed(() => NAMES[this.animal()]![3]);
  protected readonly color = computed(() => COLORS[this.kind()]);
  protected readonly sign = computed(() => SIGNS[this.kind()]);
  protected readonly name = computed(() => animalName(this.animal(), this.i18n.language()));
  protected readonly values = computed(() =>
    ANIMALS[this.animal()]!.map((_, stat) =>
      animalValue(this.animal(), stat, this.i18n.language(), this.i18n.text().trumpsUnits),
    ),
  );
}
