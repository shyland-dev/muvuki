import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { CLIENT_ROLE, RoomSocket } from '../room-socket';
import { REACTIONS, type RoomView } from '@muvuki/shared';
import { cuesBetween, hurryMs, sceneOf, type Cue } from './cues';
import { GAME_SOUNDS, voicesFor } from './game-sounds';
import { renderTune, type RenderedTune } from './render';
import { playVoice } from './synth';
import { SCENES, STYLES, TUNES, type Scene } from './tunes';

const STORAGE_KEY = 'muvuki.sound';
/** Em aparelhos com som, o que cada um quer ouvir. */
export const SOUND_PARTS = ['music', 'sounds'] as const;
export type SoundPart = (typeof SOUND_PARTS)[number];
const partKey = (part: SoundPart) => `${STORAGE_KEY}.${part}`;
const MUSIC_VOLUME = 0.4;
const EFFECTS_VOLUME = 0.8;
const FADE = 1.2;
/** Sem música em seguida, ela para de uma vez. */
const STOP = 0.15;
/** Tempo com a mesma música antes de passar para a próxima do cenário. */
const TUNE_MS = 150_000;
/** Se uma música não puder ser gerada, a atual continua e a próxima tentativa vem depois disto. */
const RETRY_MS = 5_000;
/** Com o jogo recém-aberto, o aparelho já tem o que fazer: a música do placar é gerada depois. */
const PREPARE_MS = 8_000;
/** Quanto a música acelera até o tempo acabar. O primeiro salto já se percebe, e o resto vem aos poucos. */
const TOP_SPEED = 1.4;
const FIRST_LEAP = 0.35;
const LEAP_SECONDS = 0.4;
/** A tensão começa nos últimos segundos, sem passar desta parte do tempo total. */
const TENSION_MS = 15_000;
const TENSION_SHARE = 0.5;
/** O relógio bate uma vez por segundo e, no fim, duas. */
const TICKS = [6, 5, 4, 3, 2.5, 2, 1.5, 1, 0.5].map((seconds) => seconds * 1_000);
/** Em etapas mais curtas não há aviso nem relógio. */
const TICKING_MS = 10_000;
/** Na Bomba-Relógio o tempo é segredo: a tensão é a mesma do começo ao fim. */
const BOMB_TENSION = 0.6;
/** Folga para reconhecer que a etapa acabou por tempo. */
const EXPIRY_MS = 200;
/** O navegador leva um instante para liberar o som quando ele é permitido. */
const UNLOCK_MS = 1_500;
/** Entre dois sons do mesmo instante. */
const CUE_GAP = 0.5;
/** Entre os sons de duas reações. */
const REACTION_GAP = 250;
/** Músicas prontas na memória, com uns 4 MB cada: as TVs têm pouca. */
const MAX_TUNES = 6;
/** Quanto a altura de uma jogada varia, em semitons. */
const CUE_SHIFT = 1.5;

function readChoice(key: string): boolean | null {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? null : saved === 'true';
  } catch {
    return null;
  }
}

function saveChoice(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Armazenamento bloqueado: vale até a página fechar.
  }
}

interface Track {
  readonly scene: Scene;
  readonly sources: readonly AudioBufferSourceNode[];
  readonly volume: GainNode;
  readonly tension: GainNode;
}

/**
 * Músicas e efeitos da sala. Só um aparelho toca, para vários não soarem fora de sincronia: o painel ou, sem ele, o
 * aparelho do dono. Quem joga à distância pode ligar o som do próprio.
 * Tudo é gerado aqui, sem arquivos para baixar nem direitos autorais, com Web Audio: um segundo elemento de
 * mídia poderia parar o vídeo do `KeepAwake` nas TVs.
 * No <html>, `data-music` mostra o cenário que está tocando e `data-sound`, o último efeito.
 */
@Injectable({ providedIn: 'root' })
export class Sound {
  private readonly socket = inject(RoomSocket);
  private readonly role = inject(CLIENT_ROLE);
  /** Escolha feita neste aparelho. Nulo: nenhuma. */
  private readonly choice = signal(readChoice(STORAGE_KEY));
  readonly isOn = computed(
    () =>
      !this.socket.watched &&
      (this.role === 'screen' ||
        (!this.socket.hasScreen() && (this.choice() ?? this.socket.you()?.host ?? false))),
  );
  /** Música e efeitos deste aparelho. O que o dono desliga na sala fica desligado em todos. */
  readonly parts = signal<Readonly<Record<SoundPart, boolean>>>({
    music: readChoice(partKey('music')) ?? true,
    sounds: readChoice(partKey('sounds')) ?? true,
  });
  /** A sala como este aparelho a ouve, ou `null` se ele está sem som. */
  private readonly heard = computed((): RoomView | null => {
    const room = this.isOn() ? this.socket.room() : null;
    const { music, sounds } = this.parts();
    if (!room || (music && sounds)) return room;
    const { options } = room.settings;
    return {
      ...room,
      settings: {
        ...room.settings,
        options: {
          ...options,
          music: options.music && music,
          sounds: options.sounds && sounds,
        },
      },
    };
  });
  private readonly tunes = new Map<number, Promise<RenderedTune>>();
  /** Próxima música de cada lista. Começa em um ponto sorteado, para as festas não abrirem iguais. */
  private readonly turns = new Map<readonly number[], number>();
  private context: AudioContext | null = null;
  private output: AudioNode | null = null;
  private track: Track | null = null;
  private scene: Scene | null = null;
  /** A lista que está tocando, ou a última que tocou. */
  private list: readonly number[] | null = null;
  /** Conta as trocas: uma música que fica pronta tarde demais não entra. */
  private change = 0;
  private prepareTimer: ReturnType<typeof setTimeout> | undefined;
  private tuneTimer: ReturnType<typeof setTimeout> | undefined;
  private room: RoomView | null = null;
  /** Fim do tempo dos jogadores, no relógio desta página. */
  private deadline: number | null = null;
  private stageMs = 0;
  private ticks: ReturnType<typeof setTimeout>[] = [];
  private lastReaction = 0;
  private chatCount = 0;
  private quietUntil = 0;
  private readonly isSuspended = signal(false);
  /** O navegador espera um toque para tocar, por exemplo depois de recarregar a página. */
  readonly isBlocked = computed(() => {
    const options = this.heard()?.settings.options;
    return this.isSuspended() && !!options && (options.music || options.sounds);
  });

  constructor() {
    effect(() => this.update(this.heard()));
    // As mensagens e reações vêm fora do estado da sala.
    effect(() => {
      const last = this.socket.reactions().at(-1);
      if (last && last.id !== this.lastReaction)
        this.react('react', REACTIONS.length - REACTIONS.indexOf(last.reaction));
      this.lastReaction = last?.id ?? this.lastReaction;
    });
    effect(() => {
      const count = this.socket.chat().length;
      if (count === this.chatCount + 1) this.react('chat');
      this.chatCount = count;
    });
    // O navegador só libera o som depois de um toque ou tecla.
    for (const event of ['click', 'keydown'])
      document.addEventListener(event, () => void this.context?.resume());
    addEventListener('pageshow', () => void this.context?.resume());
    // No computador, a música continua com outra aba na frente. No toque, a tela bloqueada cala o jogo.
    const isTouch = matchMedia('(pointer: coarse)').matches;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.context?.resume();
      else if (isTouch) void this.context?.suspend();
    });
  }

  /** Liga ou desliga o som deste aparelho. É em um toque que o navegador libera o som. */
  toggle(): void {
    const value = !this.isOn();
    this.choice.set(value);
    saveChoice(STORAGE_KEY, value);
    if (!value) return;
    if (!this.context) this.open();
    void this.context?.resume();
  }

  togglePart(part: SoundPart): void {
    const value = !this.parts()[part];
    this.parts.update((parts) => ({ ...parts, [part]: value }));
    saveChoice(partKey(part), value);
  }

  private update(room: RoomView | null): void {
    const before = this.room;
    this.room = room;
    if (room && !this.context) this.open();
    const expired = this.deadline !== null && performance.now() >= this.deadline - EXPIRY_MS;
    if (room && before?.code === room.code && room.settings.options.sounds)
      cuesBetween(before, room, expired).forEach((cue, index) => this.play(cue, index * CUE_GAP));
    const scene = room?.settings.options.music ? sceneOf(room) : null;
    // Dois jogos seguidos são o mesmo cenário, mas cada um tem o seu clima.
    if (scene !== this.scene || (scene && this.listOf(scene) !== this.list)) {
      this.scene = scene;
      void this.changeTune().then(() => this.schedulePrepare());
    }
    // O sistema pode calar a página, em uma ligação ou na troca de entrada da TV, sem avisar quando devolve o som.
    if (room && this.context?.state !== 'running' && document.visibilityState === 'visible')
      void this.context?.resume();
    this.followTime(room);
  }

  private open(): void {
    // Sem Web Audio, a festa segue sem som.
    if (!('AudioContext' in window)) return;
    this.context = new AudioContext();
    this.context.onstatechange = () => {
      if (this.context?.state === 'running') this.isSuspended.set(false);
      this.show();
    };
    const limiter = this.context.createDynamicsCompressor();
    limiter.connect(this.context.destination);
    this.output = limiter;
    setTimeout(() => this.isSuspended.set(this.context?.state === 'suspended'), UNLOCK_MS);
  }

  /** A lista de músicas do momento: dentro do jogo, a do clima dele. */
  private listOf(scene: Scene): readonly number[] {
    if (scene !== 'game') return SCENES[scene];
    const id = this.room?.selectedGame;
    return STYLES[id ? GAME_SOUNDS[id].style : 'party'];
  }

  private nextOf(list: readonly number[]): number {
    let turn = this.turns.get(list);
    if (turn === undefined) this.turns.set(list, (turn = Math.floor(Math.random() * list.length)));
    return list[turn % list.length]!;
  }

  private schedulePrepare(): void {
    clearTimeout(this.prepareTimer);
    const isPlaying = this.room?.phase === 'playing';
    this.prepareTimer = setTimeout(() => void this.prepare(), isPlaying ? PREPARE_MS : 0);
  }

  /** Gera a próxima música antes da hora, para a troca ser na mesma hora. */
  private async prepare(): Promise<void> {
    const { context, room } = this;
    if (!context || !room?.settings.options.music) return;
    const after = {
      lobby: 'guide',
      results: 'guide',
      awards: 'lobby',
      guide: 'game',
      lineup: 'game',
      playing: sceneOf({ ...room, phase: 'results', game: null }),
    } as const;
    const scene = after[room.phase];
    // Sem ela, a hora da troca tenta de novo.
    if (scene) await this.tune(this.nextOf(this.listOf(scene))).catch(() => null);
  }

  /** Na próxima vez, a lista toca outra música. Uma pausa no meio, como na Dança das Cadeiras, não conta. */
  private skip(list: readonly number[]): void {
    this.turns.set(list, (this.turns.get(list) ?? 0) + 1);
  }

  private tune(index: number): Promise<RenderedTune> {
    let tune = this.tunes.get(index);
    if (!tune) {
      tune = renderTune(TUNES[index]!);
      // Uma falha, como falta de memória, não fica guardada.
      tune.catch(() => this.tunes.delete(index));
    }
    // No fim da fila fica a usada por último; a primeira é a que sai.
    this.tunes.delete(index);
    this.tunes.set(index, tune);
    if (this.tunes.size > MAX_TUNES) this.tunes.delete(this.tunes.keys().next().value!);
    return tune;
  }

  // ---------- Efeitos ----------

  /** O som de uma reação ou mensagem. Várias no mesmo instante soam como uma só. */
  private react(cue: Cue, shift = 0): void {
    const now = performance.now();
    if (!this.room?.settings.options.sounds || now < this.quietUntil) return;
    this.quietUntil = now + REACTION_GAP;
    this.play(cue, 0, shift);
  }

  private play(cue: Cue, delay = 0, extraShift = 0): void {
    const { context, output } = this;
    if (!context || !output || context.state !== 'running') return;
    const volume = context.createGain();
    volume.gain.value = EFFECTS_VOLUME;
    volume.connect(output);
    const room = this.room;
    const id = room?.phase === 'playing' ? room.selectedGame : null;
    const isAction = id && (cue === 'flip' || cue === 'answer');
    const shift = isAction ? (Math.random() * 2 - 1) * CUE_SHIFT : extraShift;
    for (const voice of voicesFor(cue, id))
      playVoice(context, volume, voice, context.currentTime + delay, shift);
    document.documentElement.dataset['sound'] = cue;
  }

  // ---------- Música ----------

  /** Troca a música com uma passagem suave. A atual só sai quando a próxima está pronta: nunca há um vazio. */
  private async changeTune(): Promise<void> {
    const { context, output, scene } = this;
    const change = ++this.change;
    clearTimeout(this.tuneTimer);
    if (!scene) return this.fadeOut(STOP);
    const list = this.listOf(scene);
    if (this.list && this.list !== list) this.skip(this.list);
    this.list = list;
    if (!context || !output) return;
    let tune: RenderedTune;
    try {
      tune = await this.tune(this.nextOf(list));
    } catch {
      if (change === this.change)
        this.tuneTimer = setTimeout(() => void this.changeTune(), RETRY_MS);
      return;
    }
    // O cenário pode ter mudado enquanto a música era gerada.
    if (change !== this.change) return;
    this.fadeOut(FADE);
    const { main, tension } = tune;
    const start = context.currentTime;
    const volume = context.createGain();
    const tensionVolume = context.createGain();
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(MUSIC_VOLUME, start + FADE);
    volume.connect(output);
    tensionVolume.gain.value = 0;
    tensionVolume.connect(volume);
    const sources = [main, tension].map((buffer, index) => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(index ? tensionVolume : volume);
      source.start(start);
      return source;
    });
    this.track = { scene, sources, volume, tension: tensionVolume };
    if (list.length > 1)
      this.tuneTimer = setTimeout(() => {
        this.skip(list);
        void this.changeTune();
      }, TUNE_MS);
    this.followTension();
    this.show();
  }

  private fadeOut(seconds: number): void {
    const { context, track } = this;
    this.track = null;
    this.show();
    if (!context || !track) return;
    const now = context.currentTime;
    const { gain } = track.volume;
    const { value } = gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(value, now);
    gain.linearRampToValueAtTime(0, now + seconds);
    for (const source of track.sources) source.stop(now + seconds);
  }

  // ---------- Tensão ----------

  /** Acompanha o tempo dos jogadores. Os estados que chegam no meio da etapa não mudam nada. */
  private followTime(room: RoomView | null): void {
    const remaining = room && hurryMs(room);
    const deadline = remaining === null ? null : performance.now() + remaining;
    const isSame =
      deadline === this.deadline ||
      (deadline !== null && this.deadline !== null && Math.abs(deadline - this.deadline) < 400);
    if (isSame && deadline !== null) return;
    this.deadline = deadline;
    this.stageMs = remaining ?? 0;
    this.followTension();
    for (const timer of this.ticks) clearTimeout(timer);
    this.ticks = [];
    if (remaining === null || remaining < TICKING_MS) return;
    const plan = (cue: Cue, left: number) =>
      setTimeout(() => {
        if (this.room?.settings.options.sounds) this.play(cue);
      }, remaining - left);
    this.ticks = TICKS.map((left) => plan('tick', left));
    const tension = Math.min(TENSION_MS, remaining * TENSION_SHARE);
    if (tension > TICKS[0]!) this.ticks.push(plan('hurry', tension));
  }

  /** Agenda a aceleração até o fim do tempo ou volta ao normal, sempre aos poucos. */
  private followTension(): void {
    const { context, track, deadline } = this;
    if (!context || !track) return;
    const now = context.currentTime;
    const isBomb = this.room?.game?.id === 'bomb' && this.room.game.phase === 'playing';
    const rest = isBomb ? BOMB_TENSION : 0;
    const left = deadline === null ? null : Math.max(0, deadline - performance.now());
    const lasts = Math.min(TENSION_MS, this.stageMs * TENSION_SHARE, left ?? 0);
    const ramp = (param: AudioParam, from: number, to: number) => {
      const { value } = param;
      param.cancelScheduledValues(now);
      param.setValueAtTime(value, now);
      param.linearRampToValueAtTime(from + (to - from) * rest, now + 0.8);
      if (left === null || lasts <= 0) return;
      const start = now + Math.max(0.8, (left - lasts) / 1_000);
      param.setValueAtTime(from, start);
      param.linearRampToValueAtTime(from + (to - from) * FIRST_LEAP, start + LEAP_SECONDS);
      param.linearRampToValueAtTime(to, Math.max(start + LEAP_SECONDS + 0.1, now + left / 1_000));
    };
    for (const source of track.sources) ramp(source.playbackRate, 1, TOP_SPEED);
    ramp(track.tension.gain, 0, 1);
  }

  private show(): void {
    const { dataset } = document.documentElement;
    if (this.track && this.context?.state === 'running') dataset['music'] = this.track.scene;
    else delete dataset['music'];
  }
}
