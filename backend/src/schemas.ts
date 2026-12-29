import {
  AVATARS,
  CODE_ALPHABET,
  CODE_LENGTH,
  DRAW_COLORS,
  GAME_IDS,
  HOUSE,
  LANGUAGES,
  LIMITS,
  MEMORY_PAIRS,
  EFFECT_CHOICES,
  LIGHT_REASONS,
  OPTION_KEYS,
  PAPER,
  REACTIONS,
  ROBOT_LEVELS,
  ROOM_ACCESS,
  RULE_KEYS,
  SPECIAL_VOTES,
  SPIES,
  TEAMS,
  TOURNAMENT,
  TRUTH_BETS,
  type ClientMessage,
} from '@muvuki/shared';
import { z } from 'zod';

const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`));
const token = z.string().length(43);
/** A chave do aparelho tem o mesmo formato de um token. */
export const key = z.string().regex(/^[\w-]{43}$/);
const password = z.string().trim().min(LIMITS.passwordMin).max(LIMITS.passwordMax);
const access = z.enum(ROOM_ACCESS);
const playerId = z.string().min(1).max(8);

/** Texto digitado por jogador: sem caracteres invisíveis e com espaços simples. */
const optionalText = (max: number) =>
  z
    .string()
    .max(200)
    .transform((value) =>
      value
        .normalize('NFC')
        .replace(/[\p{C}\p{Z}\s]+/gu, ' ')
        .trim(),
    )
    .pipe(z.string().max(max));
const text = (max: number) => optionalText(max).pipe(z.string().min(1));

const action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('guess'), value: z.number().min(-1e9).max(1e9) }),
  z.object({ type: z.literal('seen') }),
  z.object({
    type: z.literal('combo'),
    round: z.number().int(),
    values: z.array(z.number().int().min(0).max(9)).min(1).max(4),
  }),
  z.object({
    type: z.literal('clue'),
    text: text(LIMITS.clueLength),
    count: z.number().int().min(1).max(SPIES.maxCount).optional(),
  }),
  z.object({ type: z.literal('accuse'), playerId }),
  z.object({ type: z.literal('word'), word: z.string().max(40) }),
  z.object({
    type: z.literal('tap'),
    round: z.number().int(),
    reactionMs: z.number().min(0).max(10_000).nullable(),
  }),
  z.object({
    type: z.literal('choose'),
    round: z.number().int(),
    option: z.number().int().min(0).max(120),
    bet: z
      .number()
      .int()
      .min(0)
      .max(TRUTH_BETS.length - 1)
      .optional(),
  }),
  z.object({
    type: z.literal('card.play'),
    cardId: z.number().int(),
    color: z.number().int().min(0).max(3).nullable(),
  }),
  z.object({ type: z.literal('card.draw') }),
  z.object({ type: z.literal('card.pass') }),
  z.object({
    type: z.literal('dart'),
    round: z.number().int(),
    x: z.number().min(-130).max(130),
    y: z.number().min(-130).max(130),
  }),
  z.object({
    type: z.literal('putt'),
    round: z.number().int(),
    angle: z.number().min(0).max(360),
    power: z.number().min(0).max(1),
  }),
  z.object({ type: z.literal('hit') }),
  z.object({ type: z.literal('stand') }),
  z.object({
    type: z.literal('sequence'),
    // Três cores na primeira rodada e mais uma em cada uma das outras.
    values: z.array(z.number().int().min(0).max(3)).max(22),
  }),
  z.object({ type: z.literal('lie'), text: text(LIMITS.quipLength) }),
  z.object({
    type: z.literal('shirt'),
    drawing: z.number().int().min(0),
    phrase: z.number().int().min(0),
  }),
  z.object({
    type: z.literal('tale'),
    round: z.number().int(),
    card: z.number().int().min(0),
    clue: text(LIMITS.quipLength).optional(),
  }),
  z.object({
    type: z.literal('answers'),
    round: z.number().int(),
    values: z.array(optionalText(LIMITS.stopLength)).max(5),
    stop: z.boolean(),
  }),
  z.object({
    type: z.literal('cells'),
    round: z.number().int(),
    values: z.array(z.number().int().min(0).max(63)).max(64),
  }),
  z.object({
    type: z.literal('flip'),
    card: z
      .number()
      .int()
      .min(0)
      .max(MEMORY_PAIRS * 2 - 1),
  }),
  z.object({
    type: z.literal('stroke'),
    round: z.number().int(),
    isNew: z.boolean(),
    stroke: z.object({
      color: z
        .number()
        .int()
        .min(0)
        .max(DRAW_COLORS.length - 1),
      wide: z.boolean(),
      points: z
        .array(z.number().int().min(0).max(Math.max(PAPER.width, PAPER.height)))
        .min(2)
        .max(LIMITS.strokeNumbers)
        .refine((points) => points.length % 2 === 0),
    }),
  }),
  z.object({ type: z.literal('stroke.undo') }),
  z.object({ type: z.literal('stroke.clear') }),
  z.object({
    type: z.literal('about'),
    question: text(LIMITS.questionLength),
    right: text(LIMITS.answerLength),
    wrong: z.tuple([text(LIMITS.answerLength), text(LIMITS.answerLength)]),
  }),
  z.object({
    type: z.literal('taps'),
    round: z.number().int(),
    count: z.number().int().min(0).max(1_000),
  }),
]);

const houseQuestion = z.object({
  question: text(LIMITS.questionLength),
  right: text(LIMITS.answerLength),
  wrong: z.tuple([text(LIMITS.answerLength), text(LIMITS.answerLength), text(LIMITS.answerLength)]),
});

/** O que quem abre a sala traz das festas anteriores. */
const memory = {
  language: z.enum(LANGUAGES).optional(),
  // Memória estragada no navegador não pode impedir a sala de abrir.
  seen: z.record(z.string().max(20), z.string().max(400)).optional().catch(undefined),
  house: z.array(houseQuestion).max(HOUSE.max).optional().catch(undefined),
};
const profile = {
  name: text(LIMITS.nameLength),
  avatar: z.enum(AVATARS),
  // Chave estragada no navegador não pode impedir ninguém de jogar.
  key: key.optional().catch(undefined),
};

const message = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('screen.create'),
    ...memory,
    effects: z.enum(EFFECT_CHOICES).optional().catch(undefined),
  }),
  z.object({ type: z.literal('screen.light'), reason: z.enum(LIGHT_REASONS).nullable() }),
  z.object({
    type: z.literal('room.create'),
    ...profile,
    ...memory,
    access: access.optional(),
    password: password.optional(),
  }),
  z.object({
    type: z.literal('screen.watch'),
    code,
    token: token.optional(),
    password: password.optional(),
  }),
  z.object({ type: z.literal('chat'), text: text(LIMITS.chatLength) }),
  z.object({
    type: z.literal('screen.join'),
    code,
    token: token.optional(),
    password: password.optional(),
  }),
  z.object({ type: z.literal('player.join'), code, ...profile, password: password.optional() }),
  z.object({ type: z.literal('player.resume'), code, token }),
  z.object({ type: z.literal('player.leave') }),
  z.object({ type: z.literal('update.now') }),
  z.object({ type: z.literal('match.sit'), isOut: z.boolean() }),
  z.object({ type: z.literal('vote'), choice: z.enum([...SPECIAL_VOTES, ...GAME_IDS]) }),
  z.object({
    type: z.literal('favorite'),
    gameId: z.enum(GAME_IDS),
    isFavorite: z.boolean(),
  }),
  z.object({
    type: z.literal('ready'),
    ready: z.boolean(),
    again: z.boolean().optional(),
  }),
  z.object({ type: z.literal('react'), reaction: z.enum(REACTIONS) }),
  z.object({ type: z.literal('team'), team: z.literal(TEAMS) }),
  z.object({ type: z.literal('host.start') }),
  z.object({ type: z.literal('host.lineup'), size: z.literal(TOURNAMENT.sizes) }),
  z.object({ type: z.literal('host.kick'), playerId }),
  z.object({ type: z.literal('host.lobby') }),
  z.object({ type: z.literal('host.awards') }),
  z.object({ type: z.literal('host.addQuestion'), question: houseQuestion }),
  z.object({ type: z.literal('host.removeQuestion'), index: z.number().int().min(0) }),
  z.object({ type: z.literal('audience.pick'), playerId }),
  z.object({ type: z.literal('audience.seat') }),
  z.object({ type: z.literal('host.robot'), level: z.literal(ROBOT_LEVELS) }),
  z.object({ type: z.literal('host.access'), access, password: password.optional() }),
  z.object({ type: z.literal('host.language'), language: z.enum(LANGUAGES) }),
  z.object({ type: z.literal('host.replay') }),
  z.object({ type: z.literal('host.effects'), choice: z.enum(EFFECT_CHOICES) }),
  z.object({ type: z.literal('host.option'), key: z.enum(OPTION_KEYS), value: z.boolean() }),
  z.object({
    type: z.literal('host.rule'),
    gameId: z.enum(GAME_IDS),
    key: z.enum(RULE_KEYS),
    value: z.number().int(),
  }),
  z.object({ type: z.literal('host.defaults') }),
  z.object({ type: z.literal('host.clearScores') }),
  z.object({ type: z.literal('game.action'), action }),
]);

export function parseMessage(data: string): ClientMessage | null {
  try {
    return message.parse(JSON.parse(data));
  } catch {
    return null;
  }
}
