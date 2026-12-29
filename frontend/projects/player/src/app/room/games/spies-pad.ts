import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Countdown, I18n, PlayerChip, RoomSocket, resetOn, AutoFocus } from '@muvuki/client';
import { LIMITS, SPIES, type SpiesView, type Team } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-spies-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
  ],
  templateUrl: './spies-pad.html',
  styleUrl: './spies-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpiesPad {
  readonly game = input.required<SpiesView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly maxLength = LIMITS.clueLength;
  protected readonly stop = SPIES.stop;
  protected readonly counts = Array.from({ length: SPIES.maxCount }, (_, index) => index + 1);
  protected readonly team = computed<Team>(() =>
    this.game().sides[1].includes(this.you()) ? 1 : 0,
  );
  protected readonly isCaptain = computed(() => this.game().captains.includes(this.you()));
  protected readonly isYourTurn = computed(() => this.game().turn === this.team());
  protected readonly canVote = computed(
    () => this.game().phase === 'guessing' && this.isYourTurn() && !this.isCaptain(),
  );
  protected readonly yourVote = computed(
    () => this.game().votes.find((vote) => vote.playerId === this.you())?.option ?? null,
  );
  /** Esvaziam a cada dica nova. */
  private readonly turnKey = () => `${this.game().round}-${this.game().step}-${this.game().turn}`;
  protected readonly clue = resetOn(this.turnKey, () => '');
  protected readonly count = resetOn(this.turnKey, () => 1);

  protected sendClue(): void {
    const text = this.clue().trim();
    if (text) this.socket.act({ type: 'clue', text, count: this.count() });
  }

  protected vote(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().step, option });
  }

  protected votesFor(option: number): number {
    return this.game().votes.filter((vote) => vote.option === option).length;
  }
}
