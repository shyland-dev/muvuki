import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  untracked,
} from '@angular/core';
import { ERROR_LABELS, PlayerChip, RoomSocket, rank } from '@muvuki/client';
import { ButtonComponent } from '@shyland-dev/ui';
import { JoinForm } from '../join/join-form';
import { GuessPad } from './games/guess-pad';
import { ImpostorPad } from './games/impostor-pad';
import { ReflexPad } from './games/reflex-pad';
import { Lobby } from './lobby';

@Component({
  selector: 'app-room',
  imports: [ButtonComponent, GuessPad, ImpostorPad, JoinForm, Lobby, PlayerChip, ReflexPad],
  templateUrl: './room.html',
  styleUrl: './room.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomPage {
  /** Código do QR Code, na URL. */
  readonly code = input<string>();
  protected readonly socket = inject(RoomSocket);
  protected readonly error = computed(() => {
    const code = this.socket.error();
    return code && ERROR_LABELS[code];
  });
  protected readonly standings = computed(() => rank(this.socket.room()?.players ?? []));
  protected readonly confirmingEnd = linkedSignal({
    source: () => this.socket.room()?.game?.phase,
    computation: () => false,
  });
  private lock: WakeLockSentinel | null = null;

  constructor() {
    effect(() => {
      const code = this.code()?.toUpperCase();
      untracked(() => {
        if (this.socket.status() === 'idle' && this.socket.session(code)) this.socket.connect();
      });
    });
    effect(() => {
      if (this.socket.room()) void this.keepAwake();
      else {
        void this.lock?.release();
        this.lock = null;
      }
    });
  }

  protected toggleReady(ready: boolean): void {
    this.socket.send({ type: 'ready', ready });
  }

  /** Pede um segundo toque: encerra a partida de todos. */
  protected endGame(): void {
    if (!this.confirmingEnd()) return this.confirmingEnd.set(true);
    this.confirmingEnd.set(false);
    this.socket.send({ type: 'host.lobby' });
  }

  /** Evita que a tela apague no meio do jogo. Sem suporte ou sem permissão, o jogo segue igual. */
  private async keepAwake(): Promise<void> {
    if (
      !('wakeLock' in navigator) ||
      (this.lock && !this.lock.released) ||
      document.visibilityState !== 'visible'
    )
      return;
    try {
      this.lock = await navigator.wakeLock.request('screen');
    } catch {
      this.lock = null;
    }
  }
}
