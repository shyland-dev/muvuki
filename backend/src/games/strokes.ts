import type { GameAction, Stroke } from '@muvuki/shared';

/** Limite de cada desenho: vários vão para as telas de uma vez. */
const MAX_NUMBERS = 3_000;

/** O desenho depois da ação. `round`: o número que o traço precisa trazer, para um atrasado não cair no seguinte. */
export function drawOn(strokes: Stroke[], action: GameAction, round: number): Stroke[] {
  if (action.type === 'stroke.undo') return strokes.slice(0, -1);
  if (action.type === 'stroke.clear') return [];
  if (action.type !== 'stroke' || action.round !== round) return strokes;
  const { isNew, stroke } = action;
  const size = strokes.reduce((sum, { points }) => sum + points.length, 0);
  if (size + stroke.points.length > MAX_NUMBERS) return strokes;
  const last = strokes.at(-1);
  if (isNew || !last) return [...strokes, stroke];
  return [...strokes.slice(0, -1), { ...last, points: [...last.points, ...stroke.points] }];
}
