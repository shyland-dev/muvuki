import { INKS, type Localized, type SuitCard } from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { ChoiceGame, type ChoiceRound } from './choice.ts';
import { shuffle, type GameContext } from './game.ts';
import { WORD_SETS } from './impostor-words.ts';
import { LIKELY_PROMPTS } from './likely-prompts.ts';
import { QUIZ_QUESTIONS } from './quiz-questions.ts';
import { RATHER_PAIRS } from './rather-pairs.ts';
import { FACTS } from './truth-facts.ts';

const HIGHER: Localized<{ prompt: string; options: readonly [string, string] }> = {
  pt: { prompt: 'A próxima carta é maior ou menor?', options: ['Maior', 'Menor'] },
  en: { prompt: 'Is the next card higher or lower?', options: ['Higher', 'Lower'] },
  es: { prompt: '¿La próxima carta es mayor o menor?', options: ['Mayor', 'Menor'] },
};

const TRUTH: Localized<readonly [string, string]> = {
  pt: ['Verdade', 'Mentira'],
  en: ['True', 'False'],
  es: ['Verdadero', 'Falso'],
};
const ODD: Localized<string> = {
  pt: 'Qual destes não combina com os outros?',
  en: 'Which one does not belong?',
  es: '¿Cuál no va con los demás?',
};
const RATHER: Localized<string> = {
  pt: 'O que você prefere?',
  en: 'Which would you rather?',
  es: '¿Qué prefieres?',
};

const between = (random: () => number, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));

function withOptions(
  prompt: string,
  answer: string,
  wrong: readonly string[],
  random: () => number,
): ChoiceRound {
  const options = shuffle([answer, ...wrong], random);
  return { prompt, options, correct: [options.indexOf(answer)] };
}

export function quizGame(context: GameContext, now: number): ChoiceGame {
  const rounds = context.draw(QUIZ_QUESTIONS, context.rules.rounds).map((question) => {
    const [prompt, answer, ...wrong] = question[context.language];
    return withOptions(prompt, answer, wrong, context.random);
  });
  return new ChoiceGame(context, now, { id: 'quiz', revealMs: 6_000, rounds });
}

/** Conta com quatro respostas próximas. A dificuldade cresce com `level`, a partir de 0. */
export function mathRound({ random }: GameContext, level: number): ChoiceRound {
  const kind = level < 3 ? 0 : between(random, 0, 2);
  let a = between(random, 5, 20 + level * 8);
  let b = between(random, 3, 15 + level * 6);
  if (kind === 1 && a < b) [a, b] = [b, a];
  if (kind === 2) [a, b] = [between(random, 3, 6 + level), between(random, 3, 9)];
  const answer = kind === 0 ? a + b : kind === 1 ? a - b : a * b;
  const near = [-10, -3, -2, -1, 1, 2, 3, 10].map((step) => answer + step);
  const wrong = shuffle(
    near.filter((value) => value >= 0),
    random,
  ).slice(0, 3);
  return withOptions(
    `${a} ${['+', '−', '×'][kind]} ${b}`,
    String(answer),
    wrong.map(String),
    random,
  );
}

export function mathGame(context: GameContext, now: number): ChoiceGame {
  const rounds = Array.from({ length: context.rules.rounds }, (_, level) =>
    mathRound(context, level),
  );
  return new ChoiceGame(context, now, { id: 'math', revealMs: 4_000, rounds });
}

/** Três palavras de uma categoria e uma de outra, das mesmas listas do Impostor. */
export function oddRound({ language, random }: GameContext): ChoiceRound {
  const [group, other] = shuffle(WORD_SETS[language], random);
  const three = shuffle(group!.words, random).slice(0, 3);
  return withOptions(ODD[language], shuffle(other!.words, random)[0]!, three, random);
}

export function oddGame(context: GameContext, now: number): ChoiceGame {
  const rounds = Array.from({ length: context.rules.rounds }, () => oddRound(context));
  return new ChoiceGame(context, now, { id: 'odd', revealMs: 5_000, rounds });
}

export function truthGame(context: GameContext, now: number): ChoiceGame {
  const rounds = context.draw(FACTS, context.rules.rounds).map(({ text, answer }): ChoiceRound => ({
    prompt: text[context.language],
    options: TRUTH[context.language],
    correct: [answer ? 0 : 1],
  }));
  return new ChoiceGame(context, now, { id: 'truth', revealMs: 6_000, rounds });
}

export function ratherGame(context: GameContext, now: number): ChoiceGame {
  const rounds = context.draw(RATHER_PAIRS, context.rules.rounds).map((pair): ChoiceRound => ({
    prompt: RATHER[context.language],
    options: pair[context.language],
    correct: null,
  }));
  return new ChoiceGame(context, now, { id: 'rather', revealMs: 7_000, rounds });
}

/** O nome de uma cor pintado com outra: vale a tinta. */
export function colorsGame(context: GameContext, now: number): ChoiceGame {
  const { random } = context;
  const names = INKS[context.language];
  const rounds = Array.from({ length: context.rules.rounds }, (): ChoiceRound => {
    const ink = between(random, 0, names.length - 1);
    const word = (ink + between(random, 1, names.length - 1)) % names.length;
    return {
      ...withOptions(
        names[word]!,
        names[ink]!,
        names.filter((_, i) => i !== ink),
        random,
      ),
      ink,
    };
  });
  return new ChoiceGame(context, now, { id: 'colors', revealMs: 3_500, rounds });
}

export function higherGame(context: GameContext, now: number): ChoiceGame {
  const deck = shuffle(suitDeck(), context.random);
  let card: SuitCard = deck.pop()!;
  const rounds = Array.from({ length: context.rules.rounds }, (): ChoiceRound => {
    // Carta de mesmo valor não tem resposta certa: vai para o fundo.
    while (deck.at(-1)!.rank === card.rank) deck.unshift(deck.pop()!);
    const nextCard = deck.pop()!;
    const round = {
      ...HIGHER[context.language],
      correct: [nextCard.rank > card.rank ? 0 : 1],
      card,
      nextCard,
    };
    card = nextCard;
    return round;
  });
  return new ChoiceGame(context, now, { id: 'higher', revealMs: 4_000, rounds });
}

export function likelyGame(context: GameContext, now: number): ChoiceGame {
  const rounds = context.draw(LIKELY_PROMPTS, context.rules.rounds).map((prompt): ChoiceRound => ({
    prompt: prompt[context.language],
    options: context.players,
    correct: null,
  }));
  return new ChoiceGame(context, now, {
    id: 'likely',
    revealMs: 8_000,
    optionsArePlayers: true,
    rounds,
  });
}
