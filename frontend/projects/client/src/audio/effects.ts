import type { Cue } from './cues';
import type { Voice } from './synth';

/** Notas seguidas, uma a cada `gap` segundos. */
const run = (
  notes: readonly number[],
  gap: number,
  seconds: number,
  volume: number,
  type: OscillatorType = 'sine',
  from = 0,
): Voice[] => notes.map((note, index) => ({ note, at: from + index * gap, seconds, volume, type }));

const chord = (notes: readonly number[], at: number, seconds: number, volume: number) =>
  run(notes, 0, seconds, volume, 'triangle', at);

/** Som de cada acontecimento. */
export const EFFECTS: Readonly<Record<Cue, readonly Voice[]>> = {
  join: run([72, 79], 0.1, 0.35, 0.25),
  leave: run([67, 60], 0.14, 0.4, 0.2),
  vote: run([76], 0, 0.15, 0.18),
  ready: run([79, 84], 0.08, 0.3, 0.2),
  hurry: run([76, 76, 81], 0.13, 0.25, 0.22, 'triangle'),
  guide: run([60, 64, 67, 72], 0.09, 0.6, 0.18),
  start: [
    ...run([60, 67, 72], 0.12, 0.3, 0.25, 'triangle'),
    ...chord([72, 76, 79], 0.36, 0.9, 0.16),
  ],
  round: run([67, 74], 0.11, 0.35, 0.2),
  go: run([72, 84], 0.07, 0.45, 0.28, 'triangle'),
  turn: run([74, 69], 0.12, 0.35, 0.2),
  answer: run([81], 0, 0.14, 0.18),
  flip: [{ noise: 2_600, seconds: 0.09, volume: 0.35 }],
  right: run([72, 76, 79, 84], 0.07, 0.45, 0.24),
  wrong: run([58, 53], 0.17, 0.4, 0.28, 'triangle'),
  foul: [{ note: 55, slideTo: 41, seconds: 0.5, volume: 0.16, type: 'sawtooth' }],
  tick: run([88], 0, 0.09, 0.22, 'triangle'),
  timeUp: [
    ...run([69, 69], 0.16, 0.2, 0.25, 'triangle'),
    { note: 57, at: 0.32, seconds: 0.8, volume: 0.32, type: 'triangle' },
  ],
  boom: [
    { note: 45, slideTo: 16, seconds: 1.2, volume: 0.7 },
    { noise: 300, seconds: 1.1, volume: 0.9 },
    { noise: 1_400, seconds: 0.35, volume: 0.4 },
  ],
  close: run([76, 79, 78], 0.09, 0.3, 0.24, 'triangle'),
  hint: run([84, 91], 0.12, 0.6, 0.18),
  skip: [{ note: 64, slideTo: 76, seconds: 0.18, volume: 0.2 }],
  streak: run([79, 84, 88, 91, 96], 0.06, 0.35, 0.18, 'triangle'),
  react: [{ note: 69, slideTo: 81, seconds: 0.12, volume: 0.2 }],
  chat: run([88, 84], 0.08, 0.16, 0.14),
  fanfare: [
    ...run([67, 67, 72], 0.14, 0.25, 0.26, 'triangle'),
    ...chord([72, 76, 79, 84], 0.46, 1.6, 0.15),
  ],
  champion: [
    ...run([67, 67, 67, 72], 0.14, 0.25, 0.26, 'triangle'),
    ...chord([65, 69, 72], 0.62, 0.5, 0.17),
    ...chord([67, 71, 74], 1.02, 0.5, 0.17),
    ...chord([72, 76, 79, 84], 1.42, 2.4, 0.16),
    ...run([84, 88, 91, 96, 91, 96], 0.12, 0.5, 0.1, 'sine', 1.6),
    { noise: 6_000, at: 1.42, seconds: 1.8, volume: 0.12 },
  ],
};
