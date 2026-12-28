/** A printed line: a rule, centred text, plain text, a label with its value, or a signature line. */
export type SlipLine =
  | { kind: 'rule' }
  | { kind: 'title' | 'center' | 'text' | 'sign'; text: string }
  | { kind: 'row'; label: string; value: string; bold?: boolean };

export const rule: SlipLine = { kind: 'rule' };
/** Centred and bold. */
export const title = (value: string): SlipLine => ({ kind: 'title', text: value });
export const center = (value: string): SlipLine => ({ kind: 'center', text: value });
export const text = (value: string): SlipLine => ({ kind: 'text', text: value });
export const sign = (who: string): SlipLine => ({ kind: 'sign', text: who });
export const row = (label: string, value: string, bold = false): SlipLine => ({ kind: 'row', label, value, bold });
