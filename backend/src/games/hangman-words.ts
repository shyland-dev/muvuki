import type { Localized } from '@muvuki/shared';
import { WORD_SETS, type WordSet } from './impostor-words.ts';

export interface HangmanWord {
  readonly category: string;
  readonly word: string;
}

/** Uma palavra só, nem curta demais para adivinhar nem comprida demais para a tela. */
const FITS = /^\p{L}{4,11}$/u;

const list = (sets: readonly WordSet[]): readonly HangmanWord[] =>
  sets.flatMap(({ category, words }) =>
    words.filter((word) => FITS.test(word)).map((word) => ({ category, word })),
  );

export const HANGMAN_WORDS: Localized<readonly HangmanWord[]> = {
  pt: list(WORD_SETS.pt),
  en: list(WORD_SETS.en),
  es: list(WORD_SETS.es),
};
