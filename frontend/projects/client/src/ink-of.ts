import type { ChoiceView } from '@muvuki/shared';

/** A tinta que engana só vale enquanto se responde: na revelação, a palavra volta à cor do texto. */
export function inkOf({ ink, result }: ChoiceView): string | null {
  if (ink === null) return null;
  return result ? 'var(--shy-neutral-50)' : `var(--muvuki-ink-${ink})`;
}
