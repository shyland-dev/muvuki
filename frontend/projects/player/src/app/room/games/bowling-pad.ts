import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  BowlingLane,
  Countdown,
  I18n,
  PlayerChip,
  ROLL_MS,
  RoomSocket,
  bowlingMarks,
  resetOn,
  onFrames,
} from '@muvuki/client';
import { BOWLING, type BowlingView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-bowling-pad',
  imports: [BowlingLane, Countdown, PlayerChip, ButtonComponent],
  templateUrl: './bowling-pad.html',
  styleUrl: './bowling-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BowlingPad {
  readonly game = input.required<BowlingView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly marks = bowlingMarks;
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly seat = computed(() =>
    this.game().seats.find(({ playerId }) => playerId === this.you()),
  );
  protected readonly canThrow = computed(() => {
    const balls = this.seat()?.balls ?? [];
    const pins = balls.reduce((sum, { fallen }) => sum + fallen.length, 0);
    return this.game().phase === 'throwing' && !!this.seat() && balls.length < 2 && pins < 10;
  });
  private readonly count = computed(() => this.seat()?.balls.length ?? 0);
  private readonly ball = computed(() => `${this.game().round}-${this.count()}`);
  /** O lado já travado, de -100 a 100, à espera da direção. */
  protected readonly locked = resetOn<number | null>(this.ball, () => null);
  /** Uma queda de conexão pode perder a jogada: na volta, a mira abre de novo. */
  private readonly isSent = resetOn(
    () => `${this.ball()}-${this.socket.connection()}`,
    () => false,
  );
  protected readonly isRolling = signal(false);
  private readonly sway = signal(0);
  private readonly isAiming = computed(
    () => this.canThrow() && !this.isSent() && !this.isRolling(),
  );
  protected readonly aim = computed(() => {
    if (!this.isAiming()) return null;
    const side = this.locked();
    const from = ((side ?? this.sway()) / 100) * BOWLING.side;
    return { from, to: side === null ? null : from + (this.sway() / 100) * BOWLING.side };
  });

  constructor() {
    effect((onCleanup) => {
      if (!this.isAiming()) return;
      const period = this.count() ? 2_000 : 2_300;
      onCleanup(
        onFrames((now) => this.sway.set(Math.round(Math.sin((now / period) * 2 * Math.PI) * 100))),
      );
    });
    // A mira e o resultado esperam a bola chegar.
    effect((onCleanup) => {
      if (!this.count()) return this.isRolling.set(false);
      this.isRolling.set(true);
      const timer = setTimeout(() => this.isRolling.set(false), ROLL_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected touch(): void {
    if (!this.isAiming()) return;
    const side = this.locked();
    if (side === null) this.locked.set(this.sway());
    else {
      const { round } = this.game();
      this.isSent.set(this.socket.act({ type: 'dart', round, x: side, y: this.sway() }));
    }
  }

  protected result(frame: readonly number[]): string {
    const text = this.i18n.text();
    const pins = frame.reduce((sum, count) => sum + count, 0);
    if (pins === 10) return frame.length === 1 ? 'Strike!' : 'Spare!';
    return pins ? text.bowlingPins(pins) : text.bowlingGutter;
  }
}
