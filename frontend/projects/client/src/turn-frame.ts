import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import type { GameView, Team } from '@muvuki/shared';
import { hasPlayed } from './done';
import { I18n } from './i18n/i18n';
import { RoomSocket } from './room-socket';

const VIBRATE_MS = 60;

interface Turn {
  readonly players: readonly string[];
  /** Nos jogos em times, a cor é a do time. */
  readonly team: Team | null;
}

const one = (id: string | null, team: Team | null = null): Turn | null =>
  id === null ? null : { players: [id], team };

/** De quem é a vez. Nos jogos em duplas, a do tabuleiro de `viewer`: o painel marca cada tabuleiro. */
export function turnOf(game: GameView, viewer: string | null): Turn | null {
  if (game.phase === 'reveal') return null;
  switch (game.id) {
    case 'impostor':
    case 'memory':
    case 'lastcard':
    case 'domino':
    case 'poker':
    case 'president':
    case 'hearts':
    case 'bids':
    case 'cheat':
    case 'oldmaid':
    case 'rummy':
    case 'liar':
    case 'sticks':
    case 'mines':
    case 'dots':
    case 'letters':
      return one(game.turn);
    case 'trumps':
      return one(game.phase === 'calling' ? game.callerId : null);
    case 'truco': {
      const table = game.tables.find(({ seats }) => viewer !== null && seats.includes(viewer));
      if (!table || table.waiting === null) return one(table?.turn ?? null);
      return { players: table.seats.filter((_, seat) => seat % 2 === table.waiting), team: null };
    }
    case 'ludo': {
      const table = game.tables.find(({ seats }) =>
        seats.some(({ playerId }) => playerId === viewer),
      );
      return !table || table.phase === 'over' ? null : one(table.seats[table.turn]!.playerId);
    }
    case 'bomb':
      return one(game.holder);
    case 'draw':
      return one(game.artistId);
    case 'defuse':
      return one(game.operatorId);
    case 'tune':
      return game.phase === 'clue' ? one(game.guideId) : null;
    case 'taboo':
    case 'mimic':
    case 'whoami':
      return one(game.speakerId, game.turn);
    case 'spies': {
      const captain = game.captains[game.turn];
      if (game.phase === 'clue') return one(captain, game.turn);
      return { players: game.sides[game.turn].filter((id) => id !== captain), team: game.turn };
    }
    case 'four':
    case 'ultimate':
    case 'chess':
    case 'checkers':
    case 'reversi':
    case 'mancala':
    case 'mill':
    case 'briscola':
    case 'escopa': {
      for (const { players, result, turn } of game.boards)
        if (result === null && viewer !== null && players.includes(viewer))
          return one(players[turn]);
      return null;
    }
    default:
      return null;
  }
}

/**
 * Moldura e etiqueta com a cor de quem está na vez. A sua, no aparelho, é mais forte que a dos outros.
 * Quando todos respondem juntos, a mesma etiqueta diz que a resposta deste aparelho chegou.
 */
@Component({
  selector: 'mv-turn-frame',
  template: `
    @for (turn of turns(); track turn.key) {
      <div
        class="frame"
        aria-hidden="true"
        [class.strong]="turn.isStrong"
        [style.color]="turn.color"
      >
        <span class="tab" [style.background-color]="turn.color">
          @if (turn.isDone) {
            <svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6" /></svg>
          }
          {{ turn.label }}
        </span>
      </div>
    }
  `,
  styles: `
    .frame {
      display: grid;
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      z-index: 1;
      align-content: start;
      justify-content: center;
      box-shadow: inset 0 0 0 calc(var(--shy-responsive-unit) * 1.5) currentColor;
      pointer-events: none;
    }

    /* Pisca na troca e para: animação sem fim pesa em TV antiga. */
    .strong {
      box-shadow:
        inset 0 0 0 calc(var(--shy-responsive-unit) * 4) currentColor,
        inset 0 0 calc(var(--shy-responsive-unit) * 14) currentColor;
      animation-name: turn-blink;
      animation-duration: 400ms;
      animation-iteration-count: 3;
    }

    .tab {
      box-sizing: border-box;
      max-width: calc(var(--muvuki-turn-size, calc(var(--shy-responsive-unit) * 7)) * 18);
      margin-top: var(--muvuki-turn-top, var(--shy-safe-area-top));
      padding-top: var(--muvuki-turn-padding, 0);
      padding-right: calc(var(--shy-responsive-unit) * 6);
      padding-bottom: calc(var(--shy-responsive-unit) * 0.5);
      padding-left: calc(var(--shy-responsive-unit) * 6);
      overflow-x: hidden;
      overflow-y: hidden;
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
      color: var(--muvuki-on-player);
      font-size: var(--muvuki-turn-size, calc(var(--shy-responsive-unit) * 7));
      font-weight: 700;
      line-height: 1.25;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    svg {
      display: inline-block;
      width: calc(var(--shy-responsive-unit) * 7);
      height: calc(var(--shy-responsive-unit) * 7);
      vertical-align: middle;
      fill: none;
      stroke: currentColor;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    @keyframes turn-blink {
      from {
        opacity: 0;
      }
    }
  `,
  host: { '[class.done]': 'isDone()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TurnFrame {
  private readonly socket = inject(RoomSocket);
  private readonly i18n = inject(I18n);
  private readonly isYours = computed(() => {
    const room = this.socket.room();
    if (!room?.game || room.you === null || this.socket.you()?.sitsOut) return false;
    return !!turnOf(room.game, room.you)?.players.includes(room.you);
  });

  /** Se este aparelho já respondeu e só falta esperar os outros. */
  protected readonly isDone = computed(() => {
    const room = this.socket.room();
    if (!room?.game || room.you === null || !room.game.participating) return false;
    if (this.socket.you()?.sitsOut || turnOf(room.game, room.you)) return false;
    return hasPlayed(room.game, room.you);
  });

  constructor() {
    // Quem olha para o painel sente a vez chegar. O iPhone não tem o recurso.
    effect(() => {
      if (this.isYours()) navigator.vibrate?.(VIBRATE_MS);
    });
  }

  /** Uma só, ou nenhuma. A lista faz a moldura nascer de novo, e piscar, a cada troca. */
  protected readonly turns = computed(() => {
    const room = this.socket.room();
    if (this.isDone())
      return [
        {
          key: 'done',
          color: 'var(--muvuki-ink-2)',
          label: this.i18n.text().sentMark,
          isStrong: false,
          isDone: true,
        },
      ];
    const turn = room?.game && turnOf(room.game, room.you);
    if (!room || !turn?.players.length) return [];
    const [first] = turn.players;
    const isYours = room.you !== null && turn.players.includes(room.you);
    const text = this.i18n.text();
    const isTeam = turn.team !== null && turn.players.length > 1;
    const whose = isTeam
      ? text.teams[turn.team!]
      : `${text.turnOf} ${this.socket.nameOf(first!, text.bot)}`;
    return [
      {
        key: turn.players.join(),
        color: turn.team === null ? this.socket.colorOf(first!) : `var(--muvuki-team-${turn.team})`,
        label: isYours ? text.fourYourTurn : whose,
        isStrong: isYours || room.you === null,
        isDone: false,
      },
    ];
  });
}
