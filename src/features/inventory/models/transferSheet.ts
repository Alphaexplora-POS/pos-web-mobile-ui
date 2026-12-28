import { escapeHtml } from '../../../shared/utils/printHtml';
import { TRANSFER_STATUS, pieces, transferTitle, type Transfer } from './transferTypes';

const when = (iso: string | null, name: string | null) =>
  iso ? `${new Date(iso).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}${name ? `, ${name}` : ''}` : '';

/** The transfer on A4, to go along with the items and be signed on both sides. */
export const transferSheet = (store: string, t: Transfer): string => {
  const facts: [string, string][] = [
    ['From', t.fromBranchName],
    ['To', t.toBranchName],
    ['Status', TRANSFER_STATUS[t.status].label],
    ['Made', when(t.createdAt, t.createdByName)],
    ['Sent', when(t.sentAt, t.sentByName)],
    ['Received', when(t.receivedAt, t.receivedByName)],
    ['Cancelled', when(t.cancelledAt, t.cancelledByName)],
    ['Notes', t.notes ?? ''],
    ['Note on receiving', t.receiveNote ?? ''],
  ];
  const rows = t.items.map((i, n) =>
    `<tr><td>${n + 1}</td><td>${escapeHtml(i.productName)}${i.variantLabel ? `, ${escapeHtml(i.variantLabel)}` : ''}</td>` +
    `<td>${escapeHtml(i.productSku)}</td><td class="n">${i.quantity}</td><td class="n">${i.receivedQty ?? ''}</td></tr>`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${transferTitle(t)}</title><style>
@page{size:A4;margin:15mm}body{font:12px/1.5 Arial,sans-serif;color:#000;margin:0}h1{font-size:18px;margin:0 0 4mm}
dl{display:grid;grid-template-columns:36mm 1fr;margin:0 0 6mm}dt{color:#444}dd{margin:0;overflow-wrap:anywhere}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:1.5mm 2mm;text-align:left}.n{text-align:right;width:22mm}
tr{break-inside:avoid}.sign{display:grid;grid-template-columns:1fr 1fr;gap:15mm;margin-top:22mm}.sign div{border-top:1px solid #000;padding-top:1mm;text-align:center}
</style></head><body><div>${escapeHtml(store)}</div><h1>Stock transfer #${t.transferNumber}</h1>
<dl>${facts.filter(([, value]) => value).map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(value)}</dd>`).join('')}</dl>
<table><thead><tr><th>#</th><th>Item</th><th>SKU</th><th class="n">Sent</th><th class="n">Received</th></tr></thead><tbody>${rows.join('')}
<tr><th colspan="3">Total pieces</th><th class="n">${pieces(t.items)}</th><th></th></tr></tbody></table>
<div class="sign"><div>Sent by (name and signature)</div><div>Received by (name and signature)</div></div></body></html>`;
};
