/** A moldura do tabuleiro e, dentro dela, fileiras de botões transparentes sobre as casas de `mv-tiles`. */
export const BOARD = `
  :host {
    display: block;
    box-sizing: border-box;
    width: 100%;
    padding-top: 1.2%;
    padding-right: 1.2%;
    padding-bottom: 1.2%;
    padding-left: 1.2%;
    border-top-left-radius: 4%;
    border-top-right-radius: 4%;
    border-bottom-right-radius: 4%;
    border-bottom-left-radius: 4%;
    background-color: var(--muvuki-frame);
  }

  .row {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
  }

  button {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: 0;
    padding-top: 0;
    padding-right: 0;
    /* Casa quadrada: a porcentagem é da largura da própria casa. */
    padding-bottom: 100%;
    padding-left: 0;
    border-top-style: none;
    border-right-style: none;
    border-bottom-style: none;
    border-left-style: none;
    background-color: transparent;
  }

  button:not(:disabled) {
    cursor: pointer;
  }

  button > svg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }
`;

/** Tabuleiro em grade com casas de `--muvuki-cell-size`, na mesma moldura. */
export const CELL_BOARD = `
  :host {
    display: block;
    width: max-content;
    margin-right: auto;
    margin-left: auto;
    padding-top: calc(var(--muvuki-cell-size) * 0.1);
    padding-right: calc(var(--muvuki-cell-size) * 0.1);
    padding-bottom: calc(var(--muvuki-cell-size) * 0.1);
    padding-left: calc(var(--muvuki-cell-size) * 0.1);
    border-top-left-radius: calc(var(--muvuki-cell-size) * 0.25);
    border-top-right-radius: calc(var(--muvuki-cell-size) * 0.25);
    border-bottom-right-radius: calc(var(--muvuki-cell-size) * 0.25);
    border-bottom-left-radius: calc(var(--muvuki-cell-size) * 0.25);
    background-color: var(--muvuki-frame);
  }

  .cells {
    display: grid;
    grid-auto-rows: var(--muvuki-cell-size);
  }

  button {
    display: block;
    position: relative;
    padding-top: 0;
    padding-right: 0;
    padding-bottom: 0;
    padding-left: 0;
    border-top-style: none;
    border-right-style: none;
    border-bottom-style: none;
    border-left-style: none;
    background-color: transparent;
    color: white;
  }

  button:not(:disabled) {
    cursor: pointer;
  }
`;
