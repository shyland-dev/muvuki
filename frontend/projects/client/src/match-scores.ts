import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { MatchRounds, PlayerPoints } from '@muvuki/shared';
import { I18n } from './i18n/i18n';
import { PlayerChip } from './player-chip';
import { PointParts } from './point-parts';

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
  imports: [PlayerChip, PointParts],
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
            <th scope="row">
              {{ i18n.text().place(row.position) }}
              <mv-player [mini]="isCompact()" [playerId]="row.playerId" />
            </th>
            @for (points of row.rounds; track $index) {
              <td [class.best]="points > 0 && points === best()[$index]">{{ points }}</td>
            }
            <td class="total">{{ row.points }}</td>
          </tr>
          @if (points().length) {
            <tr>
              <td class="why" [colSpan]="columns().length + 2">
                <mv-point-parts [playerId]="row.playerId" [from]="points()" />
              </td>
            </tr>
          }
        }
      </tbody>
    </table>
    @if (hasTie()) {
      <p>{{ i18n.text().tieNote }}</p>
    }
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
      max-width: calc(var(--shy-responsive-unit) * 84);
      padding-left: 0;
      text-align: left;
    }

    .why {
      padding-top: 0;
      padding-bottom: calc(var(--shy-responsive-unit) * 4);
      padding-left: 0;
      text-align: left;
    }

    p {
      margin-top: calc(var(--shy-responsive-unit) * 2);
      margin-bottom: 0;
      color: var(--shy-color-text-muted);
      font-size: calc(var(--shy-responsive-unit) * 7);
    }

    .best {
      color: var(--muvuki-accent-text);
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
  /** De onde vieram os pontos. Vazio: a tabela só mostra os números. */
  readonly points = input<readonly PlayerPoints[]>([]);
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
    matchTotals(this.rounds()).map((total, _, all) => ({
      ...total,
      // Quem empata divide a posição.
      position: all.filter((other) => other.points > total.points).length + 1,
      rounds: this.columns().map(
        (column) =>
          this.rounds()[column]!.find((entry) => entry.playerId === total.playerId)?.points ?? 0,
      ),
    })),
  );
  protected readonly hasTie = computed(
    () => new Set(this.rows().map(({ position }) => position)).size < this.rows().length,
  );
}
