import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  GameIcon,
  I18n,
  LANGUAGE_NAMES,
  PlayerChip,
  RoomSocket,
  SpecialIcon,
} from '@muvuki/client';
import { LANGUAGES, LIMITS, type Language, type RoomView } from '@muvuki/shared';
import { ButtonComponent, InputComponent } from '@shyland-dev/ui';

/** Faixa fina que acompanha a rolagem: código, pessoas, votação, idioma e chat. Cada botão abre um painel. */
@Component({
  selector: 'app-top-bar',
  imports: [ButtonComponent, FormsModule, GameIcon, InputComponent, PlayerChip, SpecialIcon],
  templateUrl: './top-bar.html',
  styleUrl: './top-bar.scss',
  host: { '[class.open]': '!!open()', '(document:keydown.escape)': 'open.set(null)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopBar {
  readonly room = input.required<RoomView>();
  protected readonly i18n = inject(I18n);
  protected readonly socket = inject(RoomSocket);
  protected readonly languages = LANGUAGES;
  protected readonly languageNames = LANGUAGE_NAMES;
  protected readonly maxPlayers = LIMITS.playersPerRoom;
  protected readonly maxLength = LIMITS.chatLength;
  protected readonly open = signal<'people' | 'language' | 'chat' | null>(null);
  protected readonly text = signal('');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly readId = signal(0);
  protected readonly online = computed(
    () => this.room().players.filter((player) => player.connected).length,
  );
  protected readonly votes = computed(
    () => this.room().players.filter((player) => player.connected && player.vote).length,
  );
  protected readonly unread = computed(
    () =>
      this.socket
        .chat()
        .filter(({ id, playerId }) => id > this.readId() && playerId !== this.room().you).length,
  );
  /** O idioma não muda no meio da partida: as perguntas já foram sorteadas. */
  protected readonly canTranslate = computed(
    () => !!this.socket.you()?.host && this.room().phase !== 'playing',
  );

  constructor() {
    // Com o chat aberto, tudo está lido, e a lista fica na última mensagem.
    afterRenderEffect(() => {
      const last = this.socket.chat().at(-1);
      const list = this.list()?.nativeElement;
      if (!list) return;
      list.scrollTop = list.scrollHeight;
      this.readId.set(last?.id ?? 0);
    });
  }

  protected toggle(panel: 'people' | 'language' | 'chat'): void {
    this.open.update((open) => (open === panel ? null : panel));
  }

  protected changeLanguage(language: Language): void {
    this.socket.send({ type: 'host.language', language });
    this.open.set(null);
  }

  protected send(): void {
    const text = this.text().trim();
    if (!text) return;
    this.socket.send({ type: 'chat', text });
    this.text.set('');
  }
}
