import { center, row, rule, text, title, type SlipLine } from '../../../shared/models/slip';
import { formatBusinessDate, formatManilaTime, formatMoney } from '../../terminals/models/readingFormat';
import { foot } from '../../terminals/models/readingSlip';
import { EXCHANGE_CREDIT } from './payments';
import type { PaymentLine, Refund, RefundKind } from './transactionTypes';

/** Who sold it, as on the invoice. Nothing is printed for what is not known. */
export interface ReturnSlipHeader {
  business: string;
  branch: string;
  address: string | null;
  tin: string | null;
  terminal: string | null;
  min: string | null;
  serialNumber: string | null;
  ptuNumber: string | null;
  ptuIssuedOn: string | null;
  /** False: no BIR details. */
  birAccredited: boolean;
}

export const KIND_NAMES: Record<RefundKind, string> = { refund: 'Refund', exchange: 'Exchange', return_only: 'Return only' };

const optional = (label: string, value: string | null | undefined): SlipLine[] => (value ? [row(label, value)] : []);

const reference = ({ method, reference: ref }: PaymentLine): SlipLine[] => optional(method === EXCHANGE_CREDIT ? '  New invoice' : '  Ref. No.', ref);

const payout = (payments: PaymentLine[]): SlipLine[] => {
  if (payments.length === 0) return [];
  if (payments.length === 1) return [row('Given back by', payments[0].method), ...reference(payments[0])];
  return [text('Given back by'), ...payments.flatMap((p) => [row(`  ${p.method}`, formatMoney(p.amount)), ...reference(p)])];
};

/** Sales from before the VAT was saved have none on their return: better no lines than three zeros. */
const vat = (r: Refund): SlipLine[] =>
  r.amount > 0 && r.vatableAmount + r.vatAmount + r.vatExemptAmount === 0
    ? []
    : [
        row('VATable amount', formatMoney(r.vatableAmount)),
        row('VAT (12%)', formatMoney(r.vatAmount)),
        row('VAT-exempt amount', formatMoney(r.vatExemptAmount)),
        rule,
      ];

/** A product without variants has one that is called Default. */
const itemName = (product: string, variant: string): string => (variant && variant !== 'Default' ? `${product} (${variant})` : product);

// Same content as the tablet's return slip. The agreed lines are in docs/richard-slip-lines.md, next to the repos:
// change all three together.

/** What the customer gets for returned items: a refund, an exchange, or a return without money. */
export const returnSlip = (r: Refund, h: ReturnSlipHeader, reprint: boolean): SlipLine[] => [
  ...(reprint ? [title('*** REPRINT ***')] : []),
  ...(h.business ? [title(h.business)] : []),
  ...[
    h.branch !== h.business && h.branch,
    h.address,
    ...(h.birAccredited
      ? [
          h.tin && `VAT REG TIN: ${h.tin}`,
          h.min && `MIN: ${h.min}`,
          h.serialNumber && `S/N: ${h.serialNumber}`,
          h.ptuNumber && `PTU No.: ${h.ptuNumber}`,
          h.ptuNumber && h.ptuIssuedOn && `PTU issued: ${formatBusinessDate(h.ptuIssuedOn)}`,
        ]
      : []),
  ].flatMap((line) => (line ? [center(line)] : [])),
  rule,
  title('RETURN SLIP'),
  ...(h.birAccredited ? [center('This is not an invoice')] : []),
  ...(r.returnNumber ? [row('Return No.', r.returnNumber, true)] : []),
  row('Type', KIND_NAMES[r.kind]),
  ...optional('Original invoice', r.saleNumber),
  row('Date', formatManilaTime(r.completedAt || r.createdAt)),
  ...optional('Terminal', h.terminal),
  ...optional('Requested by', r.requestedBy),
  ...optional('Approved by', r.approvedBy),
  rule,
  ...r.items.flatMap((i) => [text(itemName(i.productName, i.variantLabel)), row(`  Qty ${i.quantity}`, formatMoney(i.amount))]),
  rule,
  ...vat(r),
  row(r.kind === 'exchange' ? 'AMOUNT CREDITED' : 'AMOUNT RETURNED', formatMoney(r.amount), true),
  ...payout(r.payments),
  ...(r.reason ? [text(`Reason: ${r.reason}`)] : []),
  rule,
  ...foot([]),
];
