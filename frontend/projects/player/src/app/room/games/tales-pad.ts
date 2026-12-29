import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Countdown,
  I18n,
  PlayerChip,
  RoomSocket,
  TaleCard,
  resetOn,
  AutoFocus,
} from '@muvuki/client';
import { LIMITS, type TaleView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-tales-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
    TaleCard,
  ],
  templateUrl: './tales-pad.html',
  styleUrl: './tales-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TalesPad {
  readonly game = input.required<TaleView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly maxLength = LIMITS.quipLength;
  private readonly you = computed(() => this.socket.room()?.you);
  protected readonly isTeller = computed(() => this.game().tellerId === this.you());
  /** É a vez deste aparelho de pôr uma carta na mesa. */
  protected readonly picks = computed(
    () =>
      this.game().participating &&
      this.game().yourCard === null &&
      this.game().phase === (this.isTeller() ? 'clue' : 'picking'),
  );
  protected readonly card = resetOn(
    () => this.game().round,
    () => -1,
  );
  protected readonly clue = resetOn(
    () => this.game().round,
    () => '',
  );
  protected readonly entry = computed(() =>
    this.game().result?.entries.find((entry) => entry.playerId === this.you()),
  );
  protected readonly verdict = computed(() => {
    const t = this.i18n.text();
    const verdict = this.game().result?.verdict;
    return verdict && { some: t.taleSome, all: t.taleAll, none: t.taleNone }[verdict];
  });

  protected send(): void {
    const clue = this.isTeller() ? this.clue().trim() : undefined;
    if (this.card() < 0 || clue === '') return;
    this.socket.act({ type: 'tale', round: this.game().round, card: this.card(), clue });
  }

  protected choose(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().round, option });
  }
}
