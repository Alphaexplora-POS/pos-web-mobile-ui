import type { Tone } from '../../models/landingTypes';

// Literal class strings so Tailwind keeps them. `panel` pairs a background with text that passes 4.5:1.
export const TONE_HEX: Record<Tone, string> = {
  ember: '#E2553A',
  mango: '#F5B83D',
  pandan: '#2F9E6A',
  lagoon: '#2D7DD2',
  navy: '#1F2B44',
  gold: '#B8913A',
};

export const TONE_PANEL: Record<Tone, string> = {
  ember: 'bg-ember-ink text-white',
  mango: 'bg-mango text-navy',
  pandan: 'bg-pandan-ink text-white',
  lagoon: 'bg-lagoon-ink text-white',
  navy: 'bg-navy text-parchment',
  gold: 'bg-gold text-navy',
};

export const TONE_SOFT: Record<Tone, string> = {
  ember: 'bg-ember-light text-ember-ink',
  mango: 'bg-mango-light text-navy',
  pandan: 'bg-pandan-light text-pandan-ink',
  lagoon: 'bg-lagoon-light text-lagoon-ink',
  navy: 'bg-navy/10 text-navy',
  gold: 'bg-gold-light text-gold-ink',
};

export const TONE_TEXT: Record<Tone, string> = {
  ember: 'text-ember-ink',
  mango: 'text-gold-ink',
  pandan: 'text-pandan-ink',
  lagoon: 'text-lagoon-ink',
  navy: 'text-navy',
  gold: 'text-gold-ink',
};
