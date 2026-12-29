import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Countdown,
  Drawing,
  I18n,
  PlayerChip,
  RoomSocket,
  resetOn,
  AutoFocus,
} from '@muvuki/client';
import { LIMITS, type TelephoneView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';
import { SketchPad } from './sketch-pad';

@Component({
  selector: 'app-telephone-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    Drawing,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
    SketchPad,
  ],
  templateUrl: './telephone-pad.html',
  styleUrl: './telephone-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TelephonePad {
  readonly game = input.required<TelephoneView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isDone = computed(() => this.game().done.includes(this.you()));
  protected readonly sketch = viewChild(SketchPad);
  protected readonly line = resetOn(
    () => this.game().step,
    () => '',
  );
  protected readonly maxLength = LIMITS.quipLength;

  protected send(): void {
    const text = this.line().trim();
    if (text) this.socket.act({ type: 'lie', text });
  }

  protected finish(): void {
    this.sketch()!.flush();
    this.socket.act({ type: 'seen' });
  }

  protected like(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().album!.index, option });
  }
}
