import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n, RoomSocket } from '@muvuki/client';
import {
  GAMES,
  OPTION_KEYS,
  RULE_KEYS,
  type OptionKey,
  type RoomView,
  type RuleKey,
} from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';

/** Ajustes do dono: opções da sala e regras do jogo em que ele votou. */
@Component({
  selector: 'app-settings-panel',
  imports: [ButtonComponent],
  templateUrl: './settings-panel.html',
  styleUrl: './settings-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPanel {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  /** O som sai da TV. */
  protected readonly options = computed(() =>
    OPTION_KEYS.filter((key) => this.room().hasScreen || (key !== 'music' && key !== 'sounds')),
  );
  protected readonly game = computed(() => {
    const id = this.socket.you()?.vote ?? this.room().leadingVote;
    return GAMES.find((game) => game.id === id) ?? null;
  });
  protected readonly rules = computed(() => {
    const game = this.game();
    if (!game) return [];
    return RULE_KEYS.flatMap((key) => {
      const range = game.rules[key];
      if (!range) return [];
      const [standard, min, max, step] = range;
      const value = this.room().settings.rules[game.id]?.[key] ?? standard;
      return [
        {
          key,
          text: key === 'rounds' ? String(value) : `${value} s`,
          less: Math.max(min, value - step),
          more: Math.min(max, value + step),
          value,
        },
      ];
    });
  });

  protected toggle(key: OptionKey): void {
    this.socket.send({ type: 'host.option', key, value: !this.room().settings.options[key] });
  }

  protected change(key: RuleKey, value: number): void {
    this.socket.send({ type: 'host.rule', gameId: this.game()!.id, key, value });
  }

  protected restore(): void {
    this.socket.send({ type: 'host.defaults' });
  }

  protected clearScores(): void {
    this.socket.send({ type: 'host.clearScores' });
  }
}
