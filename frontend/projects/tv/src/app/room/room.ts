import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  CLOSE_LABELS,
  ERROR_LABELS,
  KeepAwake,
  PlayerChip,
  RoomSocket,
  gameInfo,
  rank,
} from '@muvuki/client';
import { ButtonComponent } from '@shyland-dev/ui';
import { GuessStage } from './games/guess-stage';
import { BlackjackStage } from './games/blackjack-stage';
import { ChoiceStage } from './games/choice-stage';
import { LastCardStage } from './games/last-card-stage';
import { SequenceStage } from './games/sequence-stage';
import { WordStage } from './games/word-stage';
import { ImpostorStage } from './games/impostor-stage';
import { ReflexStage } from './games/reflex-stage';
import { Lobby } from './lobby';

@Component({
  selector: 'app-room',
  imports: [
    ButtonComponent,
    BlackjackStage,
    ChoiceStage,
    LastCardStage,
    SequenceStage,
    WordStage,
    GuessStage,
    ImpostorStage,
    Lobby,
    PlayerChip,
    ReflexStage,
  ],
  templateUrl: './room.html',
  styleUrl: './room.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomPage {
  protected readonly socket = inject(RoomSocket);
  protected readonly gameInfo = gameInfo;
  protected readonly notice = computed(() => {
    const closed = this.socket.closed();
    const error = this.socket.error();
    return closed ? CLOSE_LABELS[closed] : error ? ERROR_LABELS[error] : null;
  });
  protected readonly standings = computed(() => rank(this.socket.room()?.players ?? []));

  constructor() {
    inject(KeepAwake);
    if (this.socket.session()) this.socket.connect();
  }

  protected create(): void {
    this.socket.connect({ type: 'screen.create' });
  }

  protected points(playerId: string): number {
    return (
      this.socket.room()?.results?.scores.find((entry) => entry.playerId === playerId)?.points ?? 0
    );
  }
}
