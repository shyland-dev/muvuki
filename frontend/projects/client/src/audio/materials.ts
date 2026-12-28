import type { Voice } from './synth';

const hit = (noise: number, seconds: number, volume: number, at = 0): Voice => ({
  noise,
  seconds,
  volume,
  at,
});
const tone = (
  note: number,
  seconds: number,
  volume: number,
  at = 0,
  type: OscillatorType = 'sine',
  slideTo?: number,
): Voice => ({ note, seconds, volume, at, type, ...(slideTo === undefined ? {} : { slideTo }) });
const times = (count: number, voice: (index: number) => Voice): Voice[] =>
  Array.from({ length: count }, (_, index) => voice(index));

/** O som das coisas: cada jogo escolhe os do material com que se joga. */
export const MATERIALS = {
  card: [hit(3_200, 0.07, 0.32), hit(5_600, 0.05, 0.2, 0.035)],
  shuffle: times(6, (index) => hit(3_000 + index * 350, 0.05, 0.22, index * 0.045)),
  slam: [tone(48, 0.16, 0.5, 0, 'triangle', 34), hit(1_500, 0.12, 0.5)],
  wood: [tone(83, 0.06, 0.3, 0, 'triangle', 76), hit(1_700, 0.04, 0.35)],
  stone: [tone(91, 0.05, 0.16, 0, 'triangle'), hit(3_400, 0.03, 0.4)],
  pebbles: times(4, (index) => tone(79 + index * 2, 0.06, 0.2, index * 0.09, 'triangle')),
  dice: [0, 0.06, 0.11, 0.19, 0.24, 0.33].map((at, index) =>
    hit(index % 2 ? 2_600 : 1_900, 0.035, 0.4 - index * 0.04, at),
  ),
  chip: [tone(96, 0.05, 0.14, 0, 'triangle'), hit(6_200, 0.03, 0.2), tone(98, 0.06, 0.12, 0.07)],
  coin: [tone(88, 0.08, 0.16, 0, 'square'), tone(95, 0.4, 0.12, 0.07, 'square')],
  drop: [tone(64, 0.12, 0.3, 0, 'sine', 86)],
  pour: times(6, (index) => tone(56 + index * 3, 0.1, 0.2, index * 0.055, 'sine', 62 + index * 3)),
  splash: [hit(1_100, 0.45, 0.5), hit(2_600, 0.25, 0.25, 0.05), tone(60, 0.2, 0.2, 0, 'sine', 42)],
  pencil: times(3, (index) => hit(4_000 + index * 500, 0.07, 0.22, index * 0.08)),
  key: [hit(2_600, 0.025, 0.4), tone(90, 0.02, 0.08, 0, 'square')],
  stamp: [tone(52, 0.1, 0.45, 0, 'triangle', 40), hit(900, 0.07, 0.4)],
  chalk: [hit(5_200, 0.06, 0.25), hit(4_300, 0.09, 0.2, 0.08)],
  pop: [tone(62, 0.07, 0.32, 0, 'sine', 88)],
  boing: [tone(50, 0.3, 0.3, 0, 'triangle', 74)],
  beep: [tone(84, 0.07, 0.1, 0, 'square')],
  scan: [tone(84, 0.05, 0.08, 0, 'square'), tone(91, 0.05, 0.08, 0.07, 'square')],
  laser: [tone(98, 0.2, 0.1, 0, 'sawtooth', 62)],
  engine: [tone(36, 0.45, 0.16, 0, 'sawtooth', 50)],
  metal: [
    tone(79, 0.5, 0.06, 0, 'square'),
    tone(86, 0.35, 0.05, 0, 'square'),
    hit(4_800, 0.08, 0.3),
  ],
  latch: [hit(3_800, 0.03, 0.4), tone(72, 0.05, 0.16, 0.06, 'triangle')],
  alarm: times(4, (index) => tone(index % 2 ? 76 : 81, 0.12, 0.09, index * 0.13, 'square')),
  glass: [tone(96, 0.5, 0.12), tone(103, 0.4, 0.08, 0.02), tone(108, 0.3, 0.05, 0.03)],
  shatter: [
    hit(5_200, 0.35, 0.6),
    ...times(5, (index) => tone(108 - index * 4, 0.12, 0.09, 0.05 + index * 0.05)),
  ],
  bell: [tone(84, 1, 0.16), tone(96, 0.7, 0.08), tone(91, 0.5, 0.05)],
  gong: [tone(50, 1.4, 0.35), tone(57, 1, 0.14), hit(700, 0.5, 0.2)],
  drum: [tone(50, 0.18, 0.55, 0, 'sine', 36)],
  roll: times(8, (index) => hit(1_600, 0.05, 0.14 + index * 0.03, index * 0.06)),
  clap: [hit(1_300, 0.07, 0.5), hit(1_700, 0.05, 0.3, 0.02)],
  applause: times(18, (index) =>
    hit(1_100 + ((index * 379) % 1_100), 0.07, 0.24, index * 0.055 + (index % 3) * 0.012),
  ),
  step: [hit(480, 0.07, 0.5), hit(420, 0.07, 0.4, 0.15)],
  whoosh: [hit(800, 0.22, 0.35), hit(1_900, 0.18, 0.25, 0.07)],
  kick: [tone(52, 0.12, 0.6, 0, 'sine', 32), hit(1_000, 0.06, 0.45)],
  whistle: times(2, (index) => tone(98, 0.12 + index * 0.25, 0.09, index * 0.17, 'triangle', 99)),
  thud: [tone(46, 0.14, 0.5, 0, 'triangle', 34), hit(1_300, 0.04, 0.4)],
  putt: [hit(2_100, 0.03, 0.5), tone(74, 0.08, 0.18, 0, 'triangle')],
  pins: [
    tone(45, 0.2, 0.4, 0, 'sine', 34),
    ...times(7, (index) => hit(1_500 + ((index * 611) % 1_600), 0.05, 0.42, 0.12 + index * 0.04)),
  ],
  dig: [hit(620, 0.12, 0.5), hit(850, 0.14, 0.4, 0.16)],
  creak: [tone(43, 0.35, 0.09, 0, 'sawtooth', 48)],
  growl: [tone(38, 0.5, 0.16, 0, 'sawtooth', 31), hit(260, 0.4, 0.3)],
  hiss: [hit(6_800, 0.4, 0.3)],
  hop: [tone(60, 0.1, 0.25, 0, 'triangle', 72), tone(67, 0.1, 0.2, 0.1, 'triangle', 79)],
  hee: [tone(76, 0.22, 0.1, 0, 'sawtooth', 70), tone(58, 0.35, 0.12, 0.24, 'sawtooth', 52)],
  meow: [tone(72, 0.18, 0.12, 0, 'sawtooth', 79), tone(79, 0.25, 0.1, 0.17, 'sawtooth', 70)],
  sparkle: times(5, (index) => tone([84, 88, 91, 96, 100][index]!, 0.25, 0.12, index * 0.05)),
  shimmer: times(4, (index) => tone([79, 86, 91, 98][index]!, 0.5, 0.1, index * 0.09)),
  murmur: [tone(55, 0.12, 0.2, 0, 'triangle', 58), tone(53, 0.14, 0.2, 0.14, 'triangle', 50)],
  dialing: [tone(76, 0.09, 0.12), tone(84, 0.09, 0.12), tone(79, 0.09, 0.12, 0.12)],
  shutter: [hit(3_200, 0.03, 0.45), hit(1_800, 0.05, 0.35, 0.07)],
  thread: times(5, (index) => hit(2_300, 0.025, 0.28, index * 0.05)),
  fuse: [hit(7_200, 0.3, 0.2), tone(91, 0.05, 0.1, 0, 'square')],
  cash: [hit(4_200, 0.04, 0.35), tone(91, 0.5, 0.14, 0.09), tone(96, 0.5, 0.12, 0.09)],
  gavel: [
    tone(64, 0.07, 0.45, 0, 'triangle', 55),
    hit(1_400, 0.05, 0.45),
    tone(64, 0.07, 0.45, 0.17, 'triangle', 55),
    hit(1_400, 0.05, 0.45, 0.17),
  ],
  spook: [tone(63, 0.6, 0.14, 0, 'sine', 57), tone(69, 0.6, 0.08, 0.05, 'sine', 63)],
  strum: times(4, (index) => tone([52, 59, 64, 68][index]!, 0.5, 0.16, index * 0.03, 'triangle')),
  sizzle: [hit(5_000, 0.15, 0.22), hit(6_100, 0.2, 0.2, 0.1)],
} satisfies Record<string, readonly Voice[]>;

export type Material = keyof typeof MATERIALS;
