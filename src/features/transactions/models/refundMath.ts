import type { Refund, RefundItem, Transaction, TransactionItem } from './transactionTypes';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** Pieces and money given back earlier for one item. */
interface PaidBack {
  quantity: number;
  amount: number;
}

/**
 * What the customer really paid for `quantity` of this item. The server works it out the same way: several refunds of
 * one item add up to what was paid for it, so a later one can differ by a centavo.
 */
export const paidFor = (sale: Transaction, item: TransactionItem, quantity: number, before: PaidBack): number => {
  if (quantity === 0) return 0;
  const lineTotal = (i: TransactionItem) => i.unitPrice * i.quantity;
  const subtotal = sale.items.reduce((sum, i) => sum + lineTotal(i), 0);
  const wholeSaleDiscount = Math.max(0, sale.discountTotal - sale.items.reduce((sum, i) => sum + i.discount, 0));
  const share = subtotal > 0 ? (wholeSaleDiscount * lineTotal(item)) / subtotal : 0;
  const net = Math.max(0, lineTotal(item) - item.vatRemoved - item.discount - share);
  const alone = round2((net * quantity) / item.quantity);
  const upToHere = round2(round2((net * (before.quantity + quantity)) / item.quantity) - before.amount);
  return round2(Math.abs(upToHere - alone)) <= 0.02 ? Math.max(0, upToHere) : alone;
};

const claims = (item: TransactionItem, refunds: Refund[]): RefundItem[] =>
  refunds
    .filter((r) => r.status !== 'denied')
    .flatMap((r) => r.items)
    .filter((i) => i.transactionItemId === item.id);

/** A return without money counts as returned, not as paid back. */
export const paidBack = (item: TransactionItem, refunds: Refund[]): PaidBack =>
  claims(item, refunds.filter((r) => r.kind !== 'return_only')).reduce(
    (sum, i) => ({ quantity: sum.quantity + i.quantity, amount: round2(sum.amount + i.amount) }),
    { quantity: 0, amount: 0 },
  );

/** How many of an item can still come back. Waiting refunds count too; denied ones do not. */
export const leftToRefund = (item: TransactionItem, refunds: Refund[]): number => {
  const claimed = claims(item, refunds).reduce((sum, i) => sum + i.quantity, 0);
  return Math.max(0, item.quantity - claimed);
};

export const isCash = (method: { type: string }): boolean => method.type.toLowerCase() === 'cash';
