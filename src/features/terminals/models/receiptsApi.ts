import { apiRequest } from '../../../shared/models/apiClient';

/** One sale on a Z-reading. */
export interface Receipt {
  id: string;
  /** Invoice number, else the handwritten one, else the PR number of a sale that has no invoice yet. */
  number: string;
  issuedAt: string;
  cashier: string;
  paidWith: string;
  total: number;
  voided: boolean;
}

interface RawReceipt {
  id: string;
  orNumber?: string | null;
  manualInvoiceNumber?: string | null;
  prNumber?: string | null;
  issuedAt?: string | null;
  createdAt: string;
  employeeName?: string | null;
  payments?: { paymentMethodName: string }[];
  totalAmount: string | number;
  status: string;
}

const toReceipt = (raw: RawReceipt): Receipt => ({
  id: raw.id,
  number: raw.orNumber || (raw.manualInvoiceNumber && `${raw.manualInvoiceNumber} (handwritten)`) || (raw.prNumber && `PR ${raw.prNumber}`) || 'No number',
  issuedAt: raw.issuedAt ?? raw.createdAt,
  cashier: raw.employeeName ?? '',
  paidWith: (raw.payments ?? []).map((p) => p.paymentMethodName).join(', '),
  total: Number(raw.totalAmount),
  voided: raw.status === 'voided',
});

const PAGE_SIZE = 100; // the most the server returns in one answer

/** Every sale one Z-reading covered, first to last, also those synced late from an earlier day. */
export const fetchReceipts = async (readingId: string): Promise<Receipt[]> => {
  const all: Receipt[] = [];
  for (let page = 1; ; page += 1) {
    const query = new URLSearchParams({ zReadingId: readingId, page: String(page), limit: String(PAGE_SIZE), sortDirection: 'asc' });
    const { transactions = [] } = await apiRequest<{ transactions?: RawReceipt[] }>(`/transaction/sales?${query}`);
    all.push(...transactions.map(toReceipt));
    if (transactions.length < PAGE_SIZE) return all;
  }
};

/** What the receipts add up to. A voided sale is listed but not counted. */
export const receiptsTotal = (receipts: Receipt[]): number =>
  Math.round(receipts.reduce((sum, r) => sum + (r.voided ? 0 : r.total), 0) * 100) / 100;
