import { Injectable, effect, inject, untracked } from '@angular/core';
import { I18n, RoomSocket } from '@muvuki/client';
import { DialogService } from '@shyland-dev/ui';

/** Marca, no histórico do navegador, a entrada que o botão voltar gasta dentro da sala. */
const MARK = 'muvukiRoom';

/** O voltar do navegador, dentro da sala, fecha o que estiver aberto ou pergunta antes de sair. */
@Injectable({ providedIn: 'root' })
export class LeaveGuard {
  private readonly dialog = inject(DialogService);
  private readonly i18n = inject(I18n);
  private readonly socket = inject(RoomSocket);
  private isAsking = false;
  /** Fecha o painel da barra do topo, e diz se havia um aberto. */
  closeDrawer: () => boolean = () => false;

  /** Vale enquanto durar a página. `code` é o da URL. */
  watch(code: () => string | undefined): () => void {
    const isInRoom = () => {
      const room = this.socket.room();
      return !!room && room.code === code();
    };
    // Só depois que a URL já é a da sala: antes, a troca de página apagaria a marca.
    effect(() => {
      if (isInRoom()) untracked(() => this.mark());
    });
    const onBack = () => {
      const room = this.socket.room();
      if (!room || history.state?.[MARK]) return;
      // O navegador pulou a marca e já está em outra página do app.
      if (!location.pathname.endsWith(`/${room.code}`)) return this.socket.leave();
      if (this.isAsking) return this.goHome();
      this.mark();
      if (!this.closeDrawer()) void this.ask();
    };
    addEventListener('popstate', onBack);
    return () => removeEventListener('popstate', onBack);
  }

  async ask(): Promise<void> {
    if (this.isAsking) return;
    this.isAsking = true;
    const t = this.i18n.text();
    const isLeaving = await this.dialog.confirm({
      title: t.leaveRoom,
      message: t.goHomeSure,
      confirmLabel: t.leaveRoom,
      cancelLabel: t.stayInRoom,
      intent: 'danger',
    });
    this.isAsking = false;
    if (isLeaving) this.goHome();
  }

  private goHome(): void {
    this.socket.leave();
    location.assign('/');
  }

  private mark(): void {
    if (!history.state?.[MARK]) history.pushState({ ...history.state, [MARK]: true }, '');
  }
}
