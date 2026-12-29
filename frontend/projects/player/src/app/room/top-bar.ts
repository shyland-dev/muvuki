import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
  ConfirmTap,
  GameIcon,
  I18n,
  LANGUAGE_NAMES,
  PlayerChip,
  RoomSocket,
  SpecialIcon,
} from '@muvuki/client';
import { LANGUAGES, LIMITS, type Language, type RoomView } from '@muvuki/shared';
import { ButtonComponent, InputComponent } from '@shyland-dev/ui';
import { DevicePanel } from './device-panel';
import { LeaveGuard } from './leave-guard';

type Panel = 'people' | 'language' | 'chat' | 'device' | 'leave';

/** Faixa fina que acompanha a rolagem: código, pessoas, votação, idioma, chat e ajustes do aparelho. Cada botão abre um painel. */
@Component({
  selector: 'app-top-bar',
  imports: [
    ButtonComponent,
    DevicePanel,
    FormsModule,
    GameIcon,
    InputComponent,
    PlayerChip,
    SpecialIcon,
  ],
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
  protected readonly open = signal<Panel | null>(null);
  protected readonly text = signal('');
  protected readonly confirm = new ConfirmTap();
  /** Quem só assiste não tem partida de onde sair. */
  protected readonly canLeaveMatch = computed(
    () => !!this.room().game?.participating && this.socket.you()?.sitsOut === false,
  );
  /** Parte da tela que o teclado deixa livre, em % da altura. */
  protected readonly visible = signal({ top: 0, height: 100 });
  private readonly drawer = viewChild<ElementRef<HTMLElement>>('drawer');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly readId = signal(0);
  protected readonly online = computed(
    () => this.room().players.filter((player) => player.connected).length,
  );
  protected readonly votes = computed(
    () => this.room().players.filter((player) => player.connected && player.vote).length,
  );
  /** Com a etiqueta de quem ainda está na sala, e sem quem este aparelho silenciou. */
  protected readonly messages = computed(() => {
    const { players, audience } = this.room();
    const tags = new Map([...players, ...audience].map(({ id, tag }) => [id, tag]));
    return this.socket
      .chat()
      .filter(({ playerId }) => !this.socket.muted().has(playerId))
      .map((message) => ({ ...message, tag: tags.get(message.playerId) }));
  });
  protected readonly unread = computed(
    () =>
      this.messages().filter(
        ({ id, playerId }) => id > this.readId() && playerId !== this.room().you,
      ).length,
  );
  /** O idioma não muda no meio da partida: as perguntas já foram sorteadas. */
  protected readonly canTranslate = computed(
    () => !!this.socket.you()?.host && this.room().phase !== 'playing',
  );

  constructor() {
    inject(LeaveGuard).closeDrawer = () => {
      const wasOpen = !!this.open();
      this.open.set(null);
      return wasOpen;
    };
    // Com o chat aberto, tudo está lido, e a lista fica na última mensagem.
    afterRenderEffect(() => {
      const last = this.socket.chat().at(-1);
      const list = this.list()?.nativeElement;
      // O teclado encurta a lista.
      this.visible();
      if (!list) return;
      list.scrollTop = list.scrollHeight;
      this.readId.set(last?.id ?? 0);
    });
    afterRenderEffect(() => {
      if (this.drawer()) this.fit();
    });
    // Aberto, o painel recebe o foco. Fechado, ele volta para o botão que o abriu.
    let opener: Element | null = null;
    afterRenderEffect(() => {
      const drawer = this.drawer()?.nativeElement;
      if (drawer) {
        opener = document.activeElement;
        drawer.focus({ preventScroll: true });
      } else if (opener instanceof HTMLElement) {
        opener.focus({ preventScroll: true });
        opener = null;
      }
    });
    // O teclado cobre a página sem mudar a altura dela: só a área visível avisa.
    const viewport = visualViewport;
    const onChange = () => this.fit();
    for (const event of ['resize', 'scroll']) viewport?.addEventListener(event, onChange);
    inject(DestroyRef).onDestroy(() => {
      for (const event of ['resize', 'scroll']) viewport?.removeEventListener(event, onChange);
    });
  }

  private fit(): void {
    const total = this.drawer()?.nativeElement.clientHeight;
    if (!total || !visualViewport) return;
    const { offsetTop, height, scale } = visualViewport;
    // Com zoom, a área visível também encolhe, e o painel não deve acompanhar.
    const isZoomed = scale > 1.01;
    const top = isZoomed ? 0 : (offsetTop / total) * 100;
    const size = isZoomed ? 100 : Math.min(100, (height / total) * 100);
    const visible = this.visible();
    if (visible.top !== top || visible.height !== size) this.visible.set({ top, height: size });
  }

  /** O Tab dá a volta dentro do painel, sem passar para a página atrás dele. */
  protected keepFocus(event: Event): void {
    const drawer = this.drawer()!.nativeElement;
    const items = [
      ...drawer.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)'),
    ];
    const isBack = (event as KeyboardEvent).shiftKey;
    const last = isBack ? items[0] : items.at(-1);
    const isAtEnd = document.activeElement === last || document.activeElement === drawer;
    if (!isAtEnd) return;
    event.preventDefault();
    (isBack ? items.at(-1) : items[0])?.focus();
  }

  protected toggle(panel: Panel): void {
    this.confirm.armed.set(null);
    this.open.update((open) => (open === panel ? null : panel));
  }

  protected changeLanguage(language: Language): void {
    this.socket.send({ type: 'host.language', language });
    this.open.set(null);
  }

  protected leaveMatch(): void {
    this.socket.send({ type: 'match.sit', isOut: true });
    this.open.set(null);
  }

  protected leaveRoom(): void {
    this.socket.leave();
  }

  protected send(): void {
    const text = this.text().trim();
    if (!text) return;
    if (this.socket.send({ type: 'chat', text })) this.text.set('');
  }
}
