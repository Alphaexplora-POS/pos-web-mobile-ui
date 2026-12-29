import type { CashCount } from './readingTypes';

export const COUNTED_BILLS = [1000, 500, 200, 100, 50, 20] as const;

/** What somebody types: how many of each bill, or only the total. */
export interface CashCountForm {
  byBill: boolean;
  quantities: Record<number, string>;
  coins: string;
  total: string;
}

export const emptyCashCount: CashCountForm = { byBill: true, quantities: {}, coins: '', total: '' };

export const quantityOf = (form: CashCountForm, bill: number): number => Number(form.quantities[bill] || 0);

const amountOf = (text: string): number | null =>
  text === '' || Number.isNaN(Number(text)) ? null : Math.round(Number(text) * 100) / 100;

/** Null until something is counted. `cashCount` only when it was counted by bill. */
export const countedOf = (form: CashCountForm): { countedCash: number; cashCount?: CashCount } | null => {
  if (!form.byBill) {
    const total = amountOf(form.total);
    return total === null ? null : { countedCash: total };
  }
  if (form.coins === '' && COUNTED_BILLS.every((bill) => !form.quantities[bill])) return null;
  const bills = COUNTED_BILLS.map((value) => ({ value, qty: quantityOf(form, value) }));
  const coins = amountOf(form.coins) ?? 0;
  return { countedCash: Math.round((bills.reduce((sum, b) => sum + b.value * b.qty, 0) + coins) * 100) / 100, cashCount: { bills, coins } };
};
