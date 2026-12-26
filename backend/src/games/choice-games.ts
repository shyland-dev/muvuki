import { INKS, type Localized, type SuitCard } from '@muvuki/shared';
import { suitDeck } from './cards.ts';
import { ChoiceGame, type ChoiceRound } from './choice.ts';
import { shuffle, type GameContext } from './game.ts';
import { LIKELY_PROMPTS } from './likely-prompts.ts';
import { QUIZ_QUESTIONS } from './quiz-questions.ts';

const HIGHER: Localized<{ prompt: string; options: readonly [string, string] }> = {
  pt: { prompt: 'A próxima carta é maior ou menor?', options: ['Maior', 'Menor'] },
  en: { prompt: 'Is the next card higher or lower?', options: ['Higher', 'Lower'] },
  es: { prompt: '¿La próxima carta es mayor o menor?', options: ['Mayor', 'Menor'] },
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
  const rounds = shuffle(QUIZ_QUESTIONS, context.random)
    .slice(0, 8)
    .map((question) => {
      const [prompt, answer, ...wrong] = question[context.language];
      return withOptions(prompt, answer, wrong, context.random);
    });
  return new ChoiceGame(context, now, { id: 'quiz', answerMs: 20_000, revealMs: 6_000, rounds });
}

/** A dificuldade sobe a cada rodada. */
export function mathGame(context: GameContext, now: number): ChoiceGame {
  const { random } = context;
  const rounds = Array.from({ length: 10 }, (_, index) => {
    const kind = index < 3 ? 0 : between(random, 0, 2);
    let a = between(random, 5, 20 + index * 8);
    let b = between(random, 3, 15 + index * 6);
    if (kind === 1 && a < b) [a, b] = [b, a];
    if (kind === 2) [a, b] = [between(random, 3, 6 + index), between(random, 3, 9)];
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
  });
  return new ChoiceGame(context, now, { id: 'math', answerMs: 12_000, revealMs: 4_000, rounds });
}

/** O nome de uma cor pintado com outra: vale a tinta. */
export function colorsGame(context: GameContext, now: number): ChoiceGame {
  const { random } = context;
  const names = INKS[context.language];
  const rounds = Array.from({ length: 10 }, (): ChoiceRound => {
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
  return new ChoiceGame(context, now, { id: 'colors', answerMs: 7_000, revealMs: 3_500, rounds });
}

export function higherGame(context: GameContext, now: number): ChoiceGame {
  const deck = shuffle(suitDeck(), context.random);
  let card: SuitCard = deck.pop()!;
  const rounds = Array.from({ length: 10 }, (): ChoiceRound => {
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
  return new ChoiceGame(context, now, { id: 'higher', answerMs: 12_000, revealMs: 4_000, rounds });
}

export function likelyGame(context: GameContext, now: number): ChoiceGame {
  const rounds = shuffle(LIKELY_PROMPTS, context.random)
    .slice(0, 6)
    .map((prompt): ChoiceRound => ({
      prompt: prompt[context.language],
      options: context.players,
      correct: null,
    }));
  return new ChoiceGame(context, now, {
    id: 'likely',
    answerMs: 25_000,
    revealMs: 8_000,
    optionsArePlayers: true,
    rounds,
  });
}
