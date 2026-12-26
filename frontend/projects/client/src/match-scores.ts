import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { MatchRounds } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';

/** Soma das rodadas encerradas, do maior para o menor. */
export function matchTotals(rounds: MatchRounds): { playerId: string; points: number }[] {
  const totals = new Map<string, number>();
  for (const { playerId, points } of rounds.flat())
    totals.set(playerId, (totals.get(playerId) ?? 0) + points);
  return [...totals]
    .map(([playerId, points]) => ({ playerId, points }))
    .sort((a, b) => b.points - a.points);
}

/** Rodadas mostradas: mais que isso não cabe na largura do celular. */
const COLUMNS = 5;

/** Tabela da partida: pontos de cada jogador por rodada e o total. */
@Component({
  selector: 'mv-match-scores',
  imports: [PlayerChip],
  template: `
    <table [class.compact]="isCompact()">
      <thead>
        <tr>
          <td></td>
          @for (column of columns(); track column) {
            <th scope="col">{{ column + 1 }}</th>
          }
          <th scope="col">{{ i18n.text().total }}</th>
        </tr>
      </thead>
      <tbody>
        @for (row of rows(); track row.playerId) {
          <tr>
            <th scope="row"><mv-player [mini]="isCompact()" [playerId]="row.playerId" /></th>
            @for (points of row.rounds; track $index) {
              <td [class.best]="points > 0 && points === best()[$index]">{{ points }}</td>
            }
            <td class="total">{{ row.points }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: calc(var(--shy-responsive-unit) * 7.5);
      font-variant-numeric: tabular-nums;
    }

    th,
    td {
      padding-top: calc(var(--shy-responsive-unit) * 1.5);
      padding-right: calc(var(--shy-responsive-unit) * 1.5);
      padding-bottom: calc(var(--shy-responsive-unit) * 1.5);
      padding-left: calc(var(--shy-responsive-unit) * 1.5);
      color: var(--shy-color-text-muted);
      font-weight: 400;
      text-align: right;
    }

    .compact {
      font-size: calc(var(--shy-responsive-unit) * 6.5);
    }

    th[scope='row'] {
      max-width: calc(var(--shy-responsive-unit) * 70);
      padding-left: 0;
      text-align: left;
    }

    .best {
      color: var(--muvuki-accent-400);
    }

    .total {
      color: var(--shy-color-text);
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchScores {
  readonly rounds = input.required<MatchRounds>();
  readonly limit = input(COLUMNS);
  protected readonly i18n = inject(I18n);
  protected readonly columns = computed(() =>
    this.rounds()
      .map((_, index) => index)
      .slice(-this.limit()),
  );
  /** Colunas demais para o nome: fica só o avatar. */
  protected readonly isCompact = computed(() => this.columns().length > COLUMNS);
  protected readonly best = computed(() =>
    this.columns().map((column) =>
      Math.max(...this.rounds()[column]!.map((entry) => entry.points)),
    ),
  );
  protected readonly rows = computed(() =>
    matchTotals(this.rounds()).map((total) => ({
      ...total,
      rounds: this.columns().map(
        (column) =>
          this.rounds()[column]!.find((entry) => entry.playerId === total.playerId)?.points ?? 0,
      ),
    })),
  );
}
