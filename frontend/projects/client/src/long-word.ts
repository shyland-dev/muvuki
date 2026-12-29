const LONG_WORD = 9;

/** Nome com uma palavra comprida demais para os lugares estreitos. */
export const hasLongWord = (name = '') => name.split(' ').some((word) => word.length > LONG_WORD);
