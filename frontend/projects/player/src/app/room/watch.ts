import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { I18n } from '@muvuki/client';

/** A partida como o painel a vê, para quem não está nela. O painel só mostra o que é público. */
@Component({
  selector: 'app-watch',
  template: `
    <div #frame>
      <iframe [title]="i18n.text().watching" [src]="url()"></iframe>
    </div>
    @if (canExpand) {
      <button type="button" class="option" (click)="expand(frame)">
        {{ i18n.text().fullscreen }}
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      row-gap: calc(var(--shy-responsive-unit) * 5);
    }

    iframe {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      border-top-style: none;
      border-right-style: none;
      border-bottom-style: none;
      border-left-style: none;
      border-top-left-radius: calc(var(--shy-responsive-unit) * 5);
      border-top-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-right-radius: calc(var(--shy-responsive-unit) * 5);
      border-bottom-left-radius: calc(var(--shy-responsive-unit) * 5);
    }

    div:fullscreen {
      display: grid;
      align-content: center;
    }

    .option {
      text-align: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Watch {
  readonly code = input.required<string>();
  protected readonly i18n = inject(I18n);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly canExpand = document.fullscreenEnabled;
  /** O código vem do servidor, e o endereço é sempre deste site. */
  protected readonly url = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(
      `/panel/watch/${encodeURIComponent(this.code())}`,
    ),
  );

  protected async expand(frame: HTMLElement): Promise<void> {
    await frame.requestFullscreen();
    // Só alguns navegadores deixam girar a tela.
    const orientation = screen.orientation as { lock?: (to: string) => Promise<void> };
    await orientation.lock?.('landscape').catch(() => undefined);
  }
}
