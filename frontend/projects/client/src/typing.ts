/** A tecla é de um campo ou de um painel aberto por cima, e não do jogo. */
export function isTyping({ target }: Event): boolean {
  return target instanceof Element && !!target.closest('input, textarea, select, [role="dialog"]');
}
