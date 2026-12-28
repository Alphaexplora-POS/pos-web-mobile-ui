import { row, rule, text, title, type SlipLine } from '../../../shared/models/slip';
import { formatBusinessDate, formatManilaTime, formatMoney } from './readingFormat';
import { foot, head, type SlipHeader } from './readingSlip';
import { receiptsTotal, type Receipt } from './receiptsApi';
import type { ZReading } from './readingTypes';

/** The list of receipts behind a Z-reading. It is a slip of its own, so the Z stays short. */
export const receiptsSlip = (reading: ZReading, receipts: Receipt[], header: SlipHeader): SlipLine[] => [
  ...head(header, 'RECEIPTS OF THE DAY', false),
  rule,
  row('Z number', String(reading.readingNumber)),
  row('Business date', formatBusinessDate(reading.businessDate)),
  rule,
  ...receipts.flatMap((r) => [
    row(r.number, r.voided ? 'VOIDED' : formatMoney(r.total)),
    text([formatManilaTime(r.issuedAt), r.paidWith].filter(Boolean).join(', ')),
  ]),
  rule,
  title('SUMMARY'),
  row('Receipts', String(receipts.filter((r) => !r.voided).length)),
  row('Voided', String(receipts.filter((r) => r.voided).length)),
  row('Total of receipts', formatMoney(receiptsTotal(receipts))),
  row('Less refunds', formatMoney(reading.refundAmount)),
  row('NET SALES', formatMoney(reading.netSales), true),
  ...foot([]),
];
