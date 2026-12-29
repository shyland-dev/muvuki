import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EffectsMode, UpdateNotice } from '@muvuki/client';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, UpdateNotice],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  constructor() {
    // Desde a primeira tela, para as animações já começarem como a pessoa escolheu.
    inject(EffectsMode);
    // O Safari do iPhone às vezes ignora o `touch-action` e dá zoom em toques seguidos.
    document.addEventListener('dblclick', (event) => event.preventDefault());
    // Teclados com sugestões ignoram o `maxlength`: o que passar é cortado antes de chegar ao campo.
    document.addEventListener(
      'input',
      ({ target }) => {
        if (!(target instanceof HTMLInputElement) || target.maxLength < 0) return;
        if (target.value.length > target.maxLength)
          target.value = target.value.slice(0, target.maxLength);
      },
      true,
    );
  }
}
