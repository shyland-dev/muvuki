import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/** Com mouse, o campo ou botão principal já chega pronto para o teclado. No toque não: o teclado cobriria a tela. */
@Directive({ selector: '[mvFocus]' })
export class AutoFocus {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const hasMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
      if (hasMouse && !document.querySelector('[role="dialog"]'))
        host.focus({ preventScroll: true });
    });
  }
}
