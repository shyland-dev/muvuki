import { readFileSync } from 'node:fs';
import { LANGUAGES, type Language } from '@muvuki/shared';
import { SECRET_WORDS } from './secret-words.ts';

/** Palavras de cinco letras de cada língua, sem acento. Geradas por `tools/word-lists.mjs`. */
const WORDS = new Map<Language, ReadonlySet<string>>(
  LANGUAGES.map((language) => {
    const file = readFileSync(new URL(`./word-lists/${language}.txt`, import.meta.url), 'utf8');
    // O banco entra junto: a resposta sempre tem de ser aceita.
    return [language, new Set([...file.trim().split('\n'), ...SECRET_WORDS[language]])];
  }),
);

export const isWord = (language: Language, word: string): boolean => WORDS.get(language)!.has(word);
