import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Countdown,
  type GolfAim,
  GolfCourseView,
  I18n,
  PlayerChip,
  RoomSocket,
  resetOn,
  isTyping,
} from '@muvuki/client';
import { GOLF, type GolfView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

/** Quanto da largura do campo é preciso puxar para a força máxima. */
const REACH = 0.4;
const degrees = (x: number, y: number) => ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;

@Component({
  selector: 'app-golf-pad',
  imports: [Countdown, GolfCourseView, PlayerChip, ButtonComponent],
  templateUrl: './golf-pad.html',
  styleUrl: './golf-pad.scss',
  host: {
    '(window:keydown.arrowleft)': 'nudge($event, -2, 0)',
    '(window:keydown.arrowright)': 'nudge($event, 2, 0)',
    '(window:keydown.arrowup)': 'nudge($event, 0, 0.05)',
    '(window:keydown.arrowdown)': 'nudge($event, 0, -0.05)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GolfPad {
  readonly game = input.required<GolfView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly size = GOLF;
  /** Seta que vira à esquerda. */
  protected readonly curve = 'M10 4L3 10l7 6v-4c5 0 8 2 9 8 2-8-2-12-9-12z';
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly ball = computed(() =>
    this.game().balls.find(({ playerId }) => playerId === this.you())!,
  );
  protected readonly isAiming = computed(
    () =>
      this.game().phase === 'aiming' &&
      !this.ball().isIn &&
      this.ball().strokes < GOLF.strokes &&
      !this.game().ready.includes(this.you()),
  );
  /** Começa apontada para o buraco. */
  protected readonly aim = resetOn<GolfAim>(
    () => this.game().step,
    () => {
      const { x, y } = this.ball();
      const [holeX, holeY] = this.game().course.hole;
      return { angle: degrees(holeX - x, holeY - y), power: 0.5 };
    },
  );
  private from: PointerEvent | null = null;

  /** Como um estilingue: puxar para trás aumenta a força, e a bola vai para o outro lado. */
  protected start(event: PointerEvent): void {
    if (!this.isAiming()) return;
    this.from = event;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected drag(event: PointerEvent): void {
    if (event.pointerId !== this.from?.pointerId || !this.isAiming()) return;
    const x = this.from.clientX - event.clientX;
    const y = this.from.clientY - event.clientY;
    const full = (event.currentTarget as HTMLElement).clientWidth * REACH;
    const power = Math.min(1, Math.hypot(x, y) / full);
    // Um toque sem querer não muda a mira.
    if (power > 0.05) this.aim.set({ angle: degrees(x, y), power });
  }

  protected stop(): void {
    this.from = null;
  }

  /** As setas do teclado: os lados viram a mira, e as outras mudam a força. */
  protected nudge(event: Event, angle: number, power: number): void {
    if (!this.isAiming() || isTyping(event)) return;
    event.preventDefault();
    this.turn(angle);
    this.push(power);
  }

  protected turn(by: number): void {
    this.aim.update(({ angle, power }) => ({ angle: (angle + by + 360) % 360, power }));
  }

  protected push(by: number): void {
    this.aim.update(({ angle, power }) => ({
      angle,
      power: Math.min(1, Math.max(0, power + by)),
    }));
  }

  protected putt(): void {
    this.socket.act({ type: 'putt', round: this.game().step, ...this.aim() });
  }
}
