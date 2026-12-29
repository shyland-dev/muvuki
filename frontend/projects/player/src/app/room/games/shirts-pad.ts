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
  Shirt,
  resetOn,
  AutoFocus,
} from '@muvuki/client';
import { LIMITS, SHIRT_PHRASES, type ShirtsView } from '@muvuki/shared';
import { ButtonComponent, FormFieldComponent, InputComponent } from '@shyland-dev/ui';
import { SketchPad } from './sketch-pad';

@Component({
  selector: 'app-shirts-pad',
  imports: [
    AutoFocus,
    ButtonComponent,
    Countdown,
    Drawing,
    FormFieldComponent,
    FormsModule,
    InputComponent,
    PlayerChip,
    Shirt,
    SketchPad,
  ],
  templateUrl: './shirts-pad.html',
  styleUrl: './shirts-pad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShirtsPad {
  readonly game = input.required<ShirtsView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private readonly you = computed(() => this.socket.room()?.you ?? '');
  protected readonly isDone = computed(() => this.game().done.includes(this.you()));
  protected readonly sketch = viewChild(SketchPad);
  /** Esvazia a cada frase enviada. */
  protected readonly line = resetOn(
    () => this.game().phrases.length,
    () => '',
  );
  protected readonly drawing = resetOn(
    () => this.game().phase,
    () => 0,
  );
  protected readonly phrase = resetOn(
    () => this.game().phase,
    () => 0,
  );
  protected readonly preview = computed(() => {
    const { hand } = this.game();
    const strokes = hand?.drawings[this.drawing()];
    const text = hand?.phrases[this.phrase()];
    return strokes && text !== undefined ? { strokes, text, fabric: 1 } : null;
  });
  protected readonly entry = computed(() =>
    this.game().result?.entries.find(({ playerId }) => playerId === this.you()),
  );
  protected readonly maxLength = LIMITS.quipLength;
  protected readonly maxPhrases = SHIRT_PHRASES;

  protected send(): void {
    const text = this.line().trim();
    if (text) this.socket.actOnce({ type: 'lie', text });
  }

  protected finish(): void {
    this.sketch()?.flush();
    this.socket.act({ type: 'seen' });
  }

  protected sew(): void {
    this.socket.act({ type: 'shirt', drawing: this.drawing(), phrase: this.phrase() });
  }

  protected vote(option: number): void {
    this.socket.act({ type: 'choose', round: this.game().duel!.index, option });
  }
}
