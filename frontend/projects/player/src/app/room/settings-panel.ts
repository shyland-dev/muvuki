import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { I18n, RoomSocket, resetOn } from '@muvuki/client';
import {
  GAMES,
  EFFECT_CHOICES,
  OPTION_KEYS,
  RULE_KEYS,
  type EffectChoice,
  type OptionKey,
  type RoomView,
  type RoomAccess,
  type RuleKey,
} from '@muvuki/shared';
import { ButtonComponent } from '@shyland-dev/ui';
import { AccessPicker, isAccessReady } from '../join/access-picker';

/** Ajustes do dono: opções da sala e regras do jogo em que ele votou. */
@Component({
  selector: 'app-settings-panel',
  imports: [AccessPicker, ButtonComponent],
  templateUrl: './settings-panel.html',
  styleUrl: './settings-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPanel {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  protected readonly options = OPTION_KEYS;
  protected readonly effectChoices = EFFECT_CHOICES;
  protected readonly game = computed(() => {
    const id = this.socket.you()?.vote ?? this.room().leadingVote;
    return GAMES.find((game) => game.id === id) ?? null;
  });
  /** O que já foi pedido e ainda não voltou do servidor: tocar rápido soma cada toque. */
  private readonly wanted = resetOn<Partial<Record<RuleKey, number>>>(
    () => this.room(),
    () => ({}),
  );
  protected readonly rules = computed(() => {
    const game = this.game();
    if (!game) return [];
    return RULE_KEYS.flatMap((key) => {
      const range = game.rules[key];
      if (!range) return [];
      const [standard, min, max, step] = range;
      const value = this.wanted()[key] ?? this.room().settings.rules[game.id]?.[key] ?? standard;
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

  protected readonly access = resetOn<RoomAccess>(
    () => this.room().access,
    () => this.room().access,
  );
  protected readonly password = signal('');
  /** Trocar a senha também conta como mudança. */
  protected readonly canSaveAccess = computed(
    () =>
      isAccessReady(this.access(), this.password()) &&
      (this.access() !== this.room().access || this.access() === 'password'),
  );

  protected readonly error = computed(() => {
    const code = this.socket.error();
    return code === 'list_full' || code === 'rude_name' ? this.i18n.text().errors[code] : null;
  });
  /** O estado da sala quando a pessoa salvou o acesso. */
  private savedFrom: RoomView | null = null;

  constructor() {
    // A senha só sai do campo depois que o servidor aceita.
    effect(() => {
      const hasFailed = !!this.socket.error();
      const room = this.room();
      if (!this.savedFrom || (room === this.savedFrom && !hasFailed)) return;
      this.savedFrom = null;
      if (!hasFailed) this.password.set('');
    });
  }

  protected saveAccess(): void {
    const access = this.access();
    const password = access === 'password' ? this.password().trim() : undefined;
    if (this.socket.send({ type: 'host.access', access, password })) this.savedFrom = this.room();
  }

  protected toggle(key: OptionKey): void {
    this.socket.send({ type: 'host.option', key, value: !this.room().settings.options[key] });
  }

  protected setEffects(choice: EffectChoice): void {
    this.socket.send({ type: 'host.effects', choice });
  }

  protected change(key: RuleKey, value: number): void {
    this.wanted.update((wanted) => ({ ...wanted, [key]: value }));
    this.socket.send({ type: 'host.rule', gameId: this.game()!.id, key, value });
  }

  protected restore(): void {
    this.socket.send({ type: 'host.defaults' });
  }

  protected clearScores(): void {
    this.socket.send({ type: 'host.clearScores' });
  }
}
