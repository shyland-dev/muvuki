/** A mesa e as pessoas em volta, em colunas (`--muvuki-seat-columns`). De cada uma: nome, jogada e uma linha de texto. */
export const SEATS = `
  :host {
    display: grid;
    row-gap: calc(var(--shy-responsive-unit) * 8);
    justify-items: center;
    width: 100%;
  }

  .felt {
    display: var(--muvuki-felt-display, grid);
    grid-auto-flow: column;
    align-items: center;
    column-gap: calc(var(--shy-responsive-unit) * 7);
    box-sizing: border-box;
    min-height: var(--muvuki-felt-height, calc(var(--shy-responsive-unit) * 40));
    max-width: 100%;
    padding-top: calc(var(--shy-responsive-unit) * 6);
padding-right: calc(var(--shy-responsive-unit) * 11);
padding-bottom: calc(var(--shy-responsive-unit) * 6);
padding-left: calc(var(--shy-responsive-unit) * 11);
    border-top-left-radius: var(--muvuki-felt-radius);
border-top-right-radius: var(--muvuki-felt-radius);
border-bottom-right-radius: var(--muvuki-felt-radius);
border-bottom-left-radius: var(--muvuki-felt-radius);
    background-color: var(--muvuki-felt);
    color: #ffffff;
    font-size: calc(var(--shy-responsive-unit) * 11);
  }

  .seats {
    --muvuki-avatar-size: calc(var(--shy-responsive-unit) * 10);

    display: grid;
    grid-template-columns: repeat(var(--muvuki-seat-columns, 2), minmax(0, 1fr));
    row-gap: calc(var(--shy-responsive-unit) * 5);
    column-gap: calc(var(--shy-responsive-unit) * 5);
    width: 100%;
    margin-top: 0;
margin-right: 0;
margin-bottom: 0;
margin-left: 0;
    padding-top: 0;
padding-right: 0;
padding-bottom: 0;
padding-left: 0;
    font-size: calc(var(--shy-responsive-unit) * 8);
    list-style-type: none;
  }

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: calc(var(--shy-responsive-unit) * 2);
    column-gap: calc(var(--shy-responsive-unit) * 3);
    align-items: center;
    min-width: 0;
    padding-top: calc(var(--shy-responsive-unit) * 3);
padding-right: calc(var(--shy-responsive-unit) * 5);
padding-bottom: calc(var(--shy-responsive-unit) * 3);
padding-left: calc(var(--shy-responsive-unit) * 5);
    border-top-left-radius: calc(var(--shy-responsive-unit) * 6);
border-top-right-radius: calc(var(--shy-responsive-unit) * 6);
border-bottom-right-radius: calc(var(--shy-responsive-unit) * 6);
border-bottom-left-radius: calc(var(--shy-responsive-unit) * 6);
    background-color: var(--shy-color-surface);
    text-align: left;
  }

  li mv-player {
    max-width: 100%;
    min-width: 0;
  }

  /* Com nome comprido na mesa, os nomes ganham a linha de cima, e o resto desce (--muvuki-seat-line). */
  .tall mv-player {
    grid-row-start: 1;
    grid-column-start: 1;
    grid-column-end: 3;
  }

  .tall .side {
    grid-row-start: var(--muvuki-seat-line, 2);
    grid-column-start: 2;
  }

  .tall .note {
    grid-row-start: var(--muvuki-seat-line, 2);
    grid-column-end: 2;
  }

  .turn {
    box-shadow: 0 0 0 calc(var(--shy-responsive-unit) * 2) currentColor;
  }

  .won {
    background-color: var(--muvuki-felt-soft);
  }

  .out {
    opacity: 0.7;
  }

  .side {
    color: var(--shy-color-text);
    font-size: var(--muvuki-note-size, inherit);
    font-weight: 700;
  }

  .note {
    grid-column-start: 1;
    grid-column-end: 3;
    min-height: calc(var(--muvuki-note-size, calc(var(--shy-responsive-unit) * 8.5)) * 1.3);
    overflow-x: hidden;
    overflow-y: hidden;
    color: var(--shy-color-text);
    font-size: var(--muvuki-note-size, inherit);
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .note strong {
    color: var(--muvuki-ink-text-3);
  }
`;
