/** Um som curto: nota ou ruído, com ataque rápido e queda suave. */
export interface Voice {
  /** Nota MIDI. Sem ela, é ruído em torno de `noise` Hz. */
  readonly note?: number;
  /** Nota em que a primeira termina, escorregando. */
  readonly slideTo?: number;
  readonly noise?: number;
  readonly at?: number;
  readonly seconds: number;
  readonly volume: number;
  readonly type?: OscillatorType;
}

export const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseOf(context: BaseAudioContext): AudioBuffer {
  let buffer = noises.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
    noises.set(context, buffer);
  }
  return buffer;
}

/** Agenda um som em `start` mais o atraso dele. */
export function playVoice(
  context: BaseAudioContext,
  output: AudioNode,
  voice: Voice,
  start: number,
  /** Muda a altura, em semitons: a mesma jogada nunca soa idêntica. */
  shift = 0,
): void {
  const at = start + (voice.at ?? 0);
  const end = at + voice.seconds;
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(voice.volume, at + 0.01);
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);
  envelope.connect(output);
  if (voice.note === undefined) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noiseOf(context);
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = (voice.noise ?? 3_000) * 2 ** (shift / 12);
    source.connect(filter);
    filter.connect(envelope);
    source.start(at, Math.random() * 0.5);
    source.stop(end);
    return;
  }
  const oscillator = context.createOscillator();
  oscillator.type = voice.type ?? 'sine';
  oscillator.frequency.setValueAtTime(frequency(voice.note + shift), at);
  if (voice.slideTo !== undefined)
    oscillator.frequency.exponentialRampToValueAtTime(frequency(voice.slideTo + shift), end);
  oscillator.connect(envelope);
  oscillator.start(at);
  oscillator.stop(end);
}
