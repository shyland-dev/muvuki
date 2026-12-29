import { playVoice, type Voice } from './synth';
import { BARS, STEPS, type Tune } from './tunes';

/** Basta para timbres macios e ocupa metade da memória. */
const RATE = 24_000;
/** O que ainda soa depois do último compasso. */
const TAIL_SECONDS = 2;
/** Sons agendados de uma vez. São centenas por música, e tudo junto travaria a tela em aparelhos fracos. */
const SLICE = 24;
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PENTATONIC = [0, 2, 4, 7, 9];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MINOR_PENTATONIC = [0, 3, 5, 7, 10];
const DRUMS = 'khshkhsh';

export interface RenderedTune {
  readonly main: AudioBuffer;
  /** Um compasso de pulso e tique-taque. Divide a música em partes exatas, para as duas não se desencontrarem. */
  readonly tension: AudioBuffer;
}

/** Leva a nota para a oitava que começa em `lowest`. */
const fold = (note: number, lowest: number) => ((((note - lowest) % 12) + 12) % 12) + lowest;

/** Nota de um grau da escala; os graus acima da oitava continuam subindo. */
const degree = (scale: readonly number[], index: number) =>
  scale[index % scale.length]! + 12 * Math.floor(index / scale.length);

const pause = () => new Promise((resolve) => setTimeout(resolve));

/** Gera um trecho que emenda em si mesmo: o que sobra do fim soa no começo. */
async function renderLoop(length: number, voices: readonly Voice[]): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(1, length + TAIL_SECONDS * RATE, RATE);
  for (const [index, voice] of voices.entries()) {
    if (index && index % SLICE === 0) await pause();
    playVoice(context, context.destination, voice, 0);
  }
  const samples = (await context.startRendering()).getChannelData(0);
  const loop = context.createBuffer(1, length, RATE);
  const mixed = loop.getChannelData(0);
  mixed.set(samples.subarray(0, length));
  for (let index = length; index < samples.length; index++)
    mixed[index % length]! += samples[index]!;
  return loop;
}

function mainVoices(tune: Tune, bar: number, step: number): Voice[] {
  const voices: Voice[] = [];
  const [scale, tones] = tune.minor ? [MINOR, MINOR_PENTATONIC] : [MAJOR, PENTATONIC];
  const root = Number(tune.chords[bar]) - 1;
  const chord = [0, 2, 4, 6].map((third) => fold(tune.key + degree(scale, root + third), 53));
  const melody = tune.melody[bar]!;
  for (let index = 0; index < STEPS; index++) {
    const at = (bar * STEPS + index + (index % 2 ? tune.swing : 0)) * step;
    if (tune.comping[index] === 'x')
      for (const note of chord)
        voices.push(
          { note, at, seconds: step * 3.5, volume: 0.055 },
          { note: note + 12, at, seconds: step * 1.2, volume: 0.012 },
        );
    const bass = tune.bass[index];
    if (bass !== '.') {
      const note = fold(tune.key + degree(scale, root + (bass === 'f' ? 4 : 0)), 40);
      voices.push({ note, at, seconds: step * 2.5, volume: 0.17, type: 'triangle' });
    }
    if (melody[index] !== '.') {
      const note = tune.key + degree(tones, Number(melody[index]) - 1);
      voices.push(
        // Só o seno soa longe de cansar em notas longas.
        tune.lead
          ? { note, at, seconds: 0.7, volume: 0.09, type: tune.lead }
          : { note, at, seconds: 1.4, volume: 0.13 },
        { note: note + 24, at, seconds: 0.18, volume: 0.022 },
      );
    }
    const drum = (tune.drums ?? DRUMS)[index];
    if (drum === 'k') voices.push({ note: 45, slideTo: 28, at, seconds: 0.22, volume: 0.2 });
    if (drum === 's') voices.push({ noise: 1_900, at, seconds: 0.09, volume: 0.12 });
    if (drum !== '.')
      voices.push({ noise: 7_500, at, seconds: 0.05, volume: index % 2 ? 0.07 : 0.035 });
  }
  return voices;
}

function tensionVoices(tune: Tune, step: number): Voice[] {
  return Array.from({ length: STEPS }, (_, index): Voice[] => {
    const at = index * step;
    const tick: Voice = { noise: 4_500, at, seconds: 0.04, volume: 0.16 };
    const pulse: Voice = {
      note: fold(tune.key, 40),
      at,
      seconds: step * 0.8,
      volume: index % 2 ? 0.07 : 0.13,
      type: 'triangle',
    };
    return index % 2
      ? [tick, pulse]
      : [tick, pulse, { note: 47, slideTo: 28, at, seconds: 0.2, volume: 0.2 }];
  }).flat();
}

/** Gera a música com osciladores, sem arquivos. */
export async function renderTune(tune: Tune): Promise<RenderedTune> {
  const barLength = Math.round((STEPS * 30 * RATE) / tune.bpm);
  const step = barLength / RATE / STEPS;
  const voices = Array.from({ length: BARS }, (_, bar) => mainVoices(tune, bar, step)).flat();
  return {
    main: await renderLoop(barLength * BARS, voices),
    tension: await renderLoop(barLength, tensionVoices(tune, step)),
  };
}
