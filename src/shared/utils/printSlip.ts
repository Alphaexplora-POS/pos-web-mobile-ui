import type { SlipLine } from '../models/slip';

const CSS = `
  @page { margin: 6mm }
  body { margin: 0 auto; max-width: 72mm; font: 12px/1.45 ui-monospace, Consolas, monospace; color: #000 }
  p { margin: 0; overflow-wrap: anywhere }
  hr { border: 0; border-top: 1px dashed #000; margin: 4px 0 }
  .title, .center { text-align: center }
  .title { font-weight: 700 }
  .row { display: flex; justify-content: space-between; gap: 8px }
  .row span:last-child { text-align: right }
  .bold { font-weight: 700 }
  .sign { margin-top: 36px; border-top: 1px solid #000; text-align: center }
`;

/** Opens the browser's print window with just this slip on it. */
export const printSlip = (lines: SlipLine[], name: string): void => {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  frame.setAttribute('aria-hidden', 'true');
  document.body.appendChild(frame);
  const win = frame.contentWindow;
  const doc = win?.document;
  if (!win || !doc) return frame.remove();

  const add = (parent: HTMLElement, tag: string, className = '', content = ''): HTMLElement => {
    const el = doc.createElement(tag);
    el.className = className;
    el.textContent = content; // names and notes are typed by people, so never HTML
    parent.appendChild(el);
    return el;
  };
  doc.title = name;
  add(doc.head, 'style', '', CSS);
  lines.forEach((line) => {
    if (line.kind === 'rule') return void add(doc.body, 'hr');
    if (line.kind !== 'row') return void add(doc.body, 'p', line.kind, line.text);
    const el = add(doc.body, 'p', line.bold ? 'row bold' : 'row');
    add(el, 'span', '', line.label);
    add(el, 'span', '', line.value);
  });

  win.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0));
  win.focus();
  win.print();
};
