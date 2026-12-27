import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn } from '@muvuki/client';
import { DETECTIVE, type DetectiveView } from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-detective-pad',
  imports: [ButtonComponent, Countdown, NgTemplateOutlet, PlayerChip],
  templateUrl: './detective-pad.html',
  styleUrl: './detective-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetectivePad {
  readonly game = input.required<DetectiveView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly kinds = [0, 1, 2] as const;
  protected readonly rows = Array.from({ length: DETECTIVE.perKind }, (_, index) => index);
  protected readonly perKind = DETECTIVE.perKind;
  /** Suspeitas anotadas à mão. */
  protected readonly marked = resetOn<readonly number[]>(
    () => this.game().round,
    () => [],
  );
  /** Uma carta de cada tipo. Nulo: não está acusando. */
  protected readonly accusation = resetOn<readonly (number | null)[] | null>(
    () => this.game().step,
    () => null,
  );
  protected readonly canAccuse = computed(() => !this.game().wrong.includes(this.you()));
  protected readonly isReady = computed(
    () => this.accusation()?.every((card) => card !== null) ?? false,
  );

  protected visitors(room: number): string[] {
    return this.game()
      .places.filter((place) => place.room === room)
      .map(({ playerId }) => playerId);
  }

  protected toggle(kind: number, card: number): void {
    const accusation = this.accusation();
    if (accusation)
      this.accusation.set(accusation.map((item, index) => (index === kind ? card : item)));
    else
      this.marked.update((cards) =>
        cards.includes(card) ? cards.filter((item) => item !== card) : [...cards, card],
      );
  }

  protected visit(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }

  protected accuse(): void {
    const values = this.accusation()!.map((card) => card! % DETECTIVE.perKind);
    this.socket.act({ type: 'combo', round: this.game().step, values });
    this.accusation.set(null);
  }
}
