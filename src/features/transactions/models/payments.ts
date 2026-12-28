import type { PaymentLine } from './transactionTypes';

/** e.g. "Cash + GCash". */
export const paidWith = (payments: PaymentLine[]): string => payments.map((p) => p.method).join(' + ');
