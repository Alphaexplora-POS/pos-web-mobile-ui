import type { PaymentLine } from './transactionTypes';

/** The line the server adds when returned items pay for an exchange. */
export const EXCHANGE_CREDIT = 'Exchange credit';

/** e.g. "Cash + GCash". */
export const paidWith = (payments: PaymentLine[]): string => payments.map((p) => p.method).join(' + ');
