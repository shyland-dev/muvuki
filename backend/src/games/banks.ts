import { LANGUAGES, type SeenQuestions } from '@muvuki/shared';
import { MIMIC_CARDS, WHO_CARDS } from './act-cards.ts';
import { BLUFF_QUESTIONS } from './bluff-questions.ts';
import { DRAW_WORDS } from './draw-words.ts';
import { QUESTIONS } from './guess-questions.ts';
import { HANGMAN_WORDS } from './hangman-words.ts';
import { WORD_SETS } from './impostor-words.ts';
import { LIKELY_PROMPTS } from './likely-prompts.ts';
import { QUIZ_QUESTIONS } from './quiz-questions.ts';
import { RATHER_PAIRS } from './rather-pairs.ts';
import { SECRET_WORDS } from './secret-words.ts';
import { FACTS } from './truth-facts.ts';
import { QUIP_PROMPTS } from './quip-prompts.ts';
import { STOP_TOPICS } from './stop-topics.ts';
import { TABOO_CARDS } from './taboo-cards.ts';
import { TUNE_SCALES } from './tune-scales.ts';

type Bank = readonly unknown[];

/** Todos os bancos de `context.draw`, com o nome usado para guardar o que já saiu. */
const BANKS = new Map<string, Bank>([
  ['guess', QUESTIONS],
  ['quiz', QUIZ_QUESTIONS],
  ['truth', FACTS],
  ['rather', RATHER_PAIRS],
  ['likely', LIKELY_PROMPTS],
  ['bluff', BLUFF_QUESTIONS],
  ['draw', DRAW_WORDS],
  ['quips', QUIP_PROMPTS],
  ['stop', STOP_TOPICS],
  ['taboo', TABOO_CARDS],
  ['mimic', MIMIC_CARDS],
  ['whoami', WHO_CARDS],
  ['tune', TUNE_SCALES],
  ...LANGUAGES.flatMap((language): [string, Bank][] => [
    [`word-${language}`, SECRET_WORDS[language]],
    [`impostor-${language}`, WORD_SETS[language]],
    [`hangman-${language}`, HANGMAN_WORDS[language]],
    ...WORD_SETS[language].map(({ words }, index): [string, Bank] => [
      `impostor-${language}-${index}`,
      words,
    ]),
  ]),
]);

/** Um bit por item, na ordem do banco. Por isso, perguntas novas entram sempre no fim. */
export function saveSeen(seen: ReadonlyMap<Bank, ReadonlySet<unknown>>): SeenQuestions {
  const saved: Record<string, string> = {};
  for (const [name, bank] of BANKS) {
    const items = seen.get(bank);
    if (!items?.size) continue;
    const bits = Buffer.alloc(Math.ceil(bank.length / 8));
    bank.forEach((item, index) => {
      if (items.has(item)) bits[index >> 3]! |= 1 << (index & 7);
    });
    saved[name] = bits.toString('base64');
  }
  return saved;
}

export function loadSeen(saved: SeenQuestions): Map<Bank, Set<unknown>> {
  const seen = new Map<Bank, Set<unknown>>();
  for (const [name, bank] of BANKS) {
    if (!Object.hasOwn(saved, name)) continue;
    const bits = Buffer.from(saved[name]!, 'base64');
    seen.set(
      bank,
      new Set(bank.filter((_, index) => (bits[index >> 3] ?? 0) & (1 << (index & 7)))),
    );
  }
  return seen;
}
