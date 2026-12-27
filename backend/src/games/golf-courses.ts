import { GOLF, type GolfCourse, type GolfRect } from '@muvuki/shared';

const course = (
  start: GolfCourse['start'],
  hole: GolfCourse['hole'],
  parts: Partial<Omit<GolfCourse, 'start' | 'hole'>>,
): GolfCourse => ({ walls: [], sand: [], water: [], bumpers: [], ...parts, start, hole });

export const COURSES: readonly GolfCourse[] = [
  // Portão no meio
  course([18, 45], [140, 45], { walls: [[78, 0, 6, 34], [78, 56, 6, 34]] }), // prettier-ignore
  // Dois degraus
  course([18, 72], [142, 18], { walls: [[50, 0, 8, 55], [100, 35, 8, 55]] }), // prettier-ignore
  // Pino e banco de areia
  course([18, 45], [138, 45], { sand: [[104, 22, 18, 46]], bumpers: [[70, 45, 8]] }),
  // Lago
  course([18, 18], [140, 70], { water: [[58, 34, 38, 56]], walls: [[114, 0, 6, 50]] }),
  // Fliperama
  course([18, 45], [142, 45], {
    bumpers: [[55, 25, 7], [55, 65, 7], [80, 45, 7], [105, 25, 7], [105, 65, 7]], // prettier-ignore
  }),
  // Volta completa
  course([20, 20], [20, 70], { walls: [[0, 41, 118, 8]] }),
  // Ziguezague
  course([18, 18], [142, 20], {
    walls: [[45, 0, 6, 60], [80, 30, 6, 60], [115, 0, 6, 60]], // prettier-ignore
  }),
  // Forte, com a entrada por trás
  course([18, 45], [126, 45], {
    walls: [[108, 22, 5, 46], [113, 22, 26, 5], [113, 63, 26, 5]], // prettier-ignore
    sand: [[84, 34, 16, 22]],
  }),
  // Ponte
  course([18, 45], [142, 72], {
    water: [[66, 0, 16, 34], [66, 56, 16, 34]], // prettier-ignore
    walls: [[108, 40, 6, 50]],
  }),
  // Areia dos dois lados
  course([18, 70], [140, 20], {
    sand: [[40, 0, 30, 38], [92, 52, 30, 38]], // prettier-ignore
    bumpers: [[81, 45, 9]],
  }),
];

/** O mesmo campo de cabeça para baixo, para variar. */
export function flipped({ start, hole, walls, sand, water, bumpers }: GolfCourse): GolfCourse {
  const point = ([x, y]: readonly [number, number]) => [x, GOLF.height - y] as const;
  const rect = ([x, y, width, height]: GolfRect): GolfRect => [
    x,
    GOLF.height - y - height,
    width,
    height,
  ];
  return {
    start: point(start),
    hole: point(hole),
    walls: walls.map(rect),
    sand: sand.map(rect),
    water: water.map(rect),
    bumpers: bumpers.map(([x, y, radius]) => [x, GOLF.height - y, radius]),
  };
}
