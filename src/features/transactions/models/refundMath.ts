import type { Refund, Transaction, TransactionItem } from './transactionTypes';

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** What the customer really paid for `quantity` of this item. The server works it out the same way. */
export const paidFor = (sale: Transaction, item: TransactionItem, quantity: number): number => {
  const lineTotal = (i: TransactionItem) => i.unitPrice * i.quantity;
  const subtotal = sale.items.reduce((sum, i) => sum + lineTotal(i), 0);
  const wholeSaleDiscount = Math.max(0, sale.discountTotal - sale.items.reduce((sum, i) => sum + i.discount, 0));
  const share = subtotal > 0 ? (wholeSaleDiscount * lineTotal(item)) / subtotal : 0;
  const net = Math.max(0, lineTotal(item) - item.vatRemoved - item.discount - share);
  return round2((net * quantity) / item.quantity);
};

/** How many of an item can still be refunded. Waiting refunds count too; denied ones do not. */
export const leftToRefund = (item: TransactionItem, refunds: Refund[]): number => {
  const claimed = refunds
    .filter((r) => r.status !== 'denied')
    .flatMap((r) => r.items)
    .filter((i) => i.transactionItemId === item.id)
    .reduce((sum, i) => sum + i.quantity, 0);
  return Math.max(0, item.quantity - claimed);
};

export const isCash = (method: { type: string }): boolean => method.type.toLowerCase() === 'cash';
