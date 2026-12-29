import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  signal,
  inject,
  input,
} from '@angular/core';
import { Countdown, Dartboard, I18n, PlayerChip, RoomSocket, resetOn } from '@muvuki/client';
import { DARTS, type DartsView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-darts-pad',
  imports: [Countdown, Dartboard, PlayerChip, ButtonComponent],
  templateUrl: './darts-pad.html',
  styleUrl: './darts-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DartsPad {
  readonly game = input.required<DartsView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly slots = [0, 1, 2];
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );
  protected readonly isThrowing = computed(
    () => this.game().phase === 'throwing' && (this.seat()?.darts.length ?? 3) < DARTS.darts,
  );
  protected readonly darts = computed(() => {
    const seats = this.seat() ? [this.seat()!] : this.game().seats;
    return seats.flatMap(({ playerId, darts }) =>
      darts.map((dart) => ({ ...dart, color: this.socket.colorOf(playerId) })),
    );
  });
  protected readonly roundTotal = computed(() =>
    (this.seat()?.darts ?? []).reduce((sum, { score }) => sum + score, 0),
  );
  private readonly dart = computed(() => `${this.game().round}-${this.seat()?.darts.length}`);
  /** O lado já travado, à espera da altura. Um dardo por vez: a mira para até o anterior chegar. */
  protected readonly locked = resetOn<number | null>(this.dart, () => null);
  /** Uma queda de conexão pode perder a jogada: na volta, a mira abre de novo. */
  private readonly isSent = resetOn(
    () => `${this.dart()}-${this.socket.connection()}`,
    () => false,
  );
  private readonly sway = signal(0);
  protected readonly aim = computed(() => {
    if (!this.isThrowing() || this.isSent()) return null;
    const x = this.locked();
    return x === null ? { x: this.sway(), y: null } : { x, y: this.sway() };
  });

  constructor() {
    effect((onCleanup) => {
      if (!this.isThrowing()) return;
      // Cada dardo da rodada balança mais depressa.
      const period = 2_300 - (this.seat()?.darts.length ?? 0) * 350;
      let frame = 0;
      const swing = (time: number) => {
        this.sway.set(Math.round(Math.sin((time / period) * 2 * Math.PI) * 108));
        frame = requestAnimationFrame(swing);
      };
      frame = requestAnimationFrame(swing);
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  protected touch(): void {
    const aim = this.aim();
    if (!aim) return;
    if (aim.y === null) this.locked.set(aim.x);
    else {
      this.isSent.set(true);
      this.socket.act({ type: 'dart', round: this.game().round, x: aim.x, y: aim.y });
    }
  }
}
