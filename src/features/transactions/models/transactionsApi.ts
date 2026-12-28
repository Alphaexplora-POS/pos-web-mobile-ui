import type { CreateRefundInput, CreateSaleInput, PaymentLine, PosSession, Prescription, Refund, RefundKind, RefundStatus, SessionSummary, Transaction, TransactionFilters } from './transactionTypes';
import { apiRequest, invalidateCache } from '../../../shared/models/apiClient';
import { SERVER_PAGE_SIZE, toServerPage, type ServerPage } from '../../../shared/hooks/useServerPagination';

const CACHE_OPTIONS = { cache: true as const, cacheTtlMs: 60_000 };

export const invalidateTransactionsCache = (): void => {
  invalidateCache('GET /transaction/sales');
  invalidateCache('GET /refund/refunds');
  invalidateCache('GET /identity/sessions');
};

interface RawTransactionItem {
  id: string;
  productVariantId: string;
  productName: string;
  variantLabel: string;
  unitPrice: string | number;
  quantity: number;
  vatRemoved?: string | number;
}

interface RawDiscount {
  transactionItemId: string | null;
  label: string;
  discountAmount: string | number;
  idNumber?: string | null;
  holderName?: string | null;
}

interface RawPayment {
  paymentMethodId: string;
  paymentMethodName: string;
  amount: string | number;
  referenceNumber?: string | null;
}

interface RawTransaction {
  id: string;
  branchId: string;
  branchName?: string | null;
  clientId: string;
  sessionId: string;
  employeeId: string;
  employeeName: string;
  orNumber?: string | null;
  manualInvoiceNumber?: string | null;
  issuedAt?: string | null;
  prNumber?: string | null;
  subtotal: string | number;
  totalDiscount: string | number;
  totalAmount: string | number;
  status: string;
  createdAt: string;
  vatRemoved?: string | number;
  vatExemptSales?: string | number;
  items: RawTransactionItem[];
  payments: RawPayment[];
  discounts?: RawDiscount[];
  returnNumber?: string | null;
}

interface RawRefund {
  id: string;
  transactionId: string;
  branchId: string;
  saleNumber?: string | null;
  salePayments?: RawPayment[];
  kind?: RefundKind;
  returnNumber?: string | null;
  returnTerminalId?: string | null;
  refundAmount: string | number;
  vatableAmount?: string | number;
  vatAmount?: string | number;
  vatExemptAmount?: string | number;
  reasonLabel: string | null;
  notes?: string | null;
  initiatedByName?: string | null;
  approvedByName?: string | null;
  createdAt: string;
  completedAt?: string | null;
  status: string;
  items?: { transactionItemId: string; productName: string; variantLabel: string; quantity: number; lineTotal: string | number; restock: boolean }[];
  payments?: RawPayment[];
}

interface RawSession {
  id: string;
  branchId: string;
  employeeId: string;
  openedAt: string;
  closedAt: string | null;
  status: string;
  branch?: { id: string; name: string } | null;
  employee?: { id: string; firstName: string; lastName: string } | null;
}

const num = (v: string | number): number => (typeof v === 'number' ? v : Number(v));

const toTransactionItem = (raw: RawTransactionItem, discounts: RawDiscount[]): Transaction['items'][number] => ({
  id: raw.id,
  productVariantId: raw.productVariantId,
  productId: raw.productVariantId,
  productName: raw.productName,
  variantSku: raw.variantLabel,
  quantity: raw.quantity,
  unitPrice: num(raw.unitPrice),
  discount: discounts.filter((d) => d.transactionItemId === raw.id).reduce((sum, d) => sum + num(d.discountAmount), 0),
  vatRemoved: num(raw.vatRemoved ?? 0),
});

const toPayment = (raw: RawPayment): PaymentLine => ({
  method: raw.paymentMethodName,
  amount: num(raw.amount),
  reference: raw.referenceNumber ?? '',
});

const toTransaction = (raw: RawTransaction): Transaction => ({
  id: raw.id,
  branchId: raw.branchId,
  branchName: raw.branchName ?? '',
  clientId: raw.clientId,
  sessionId: raw.sessionId,
  employeeId: raw.employeeId,
  employeeName: raw.employeeName,
  orNumber: raw.orNumber ?? undefined,
  manualInvoiceNumber: raw.manualInvoiceNumber ?? undefined,
  prNumber: raw.prNumber ?? undefined,
  status: raw.status ?? 'completed',
  items: (raw.items ?? []).map((item) => toTransactionItem(item, raw.discounts ?? [])),
  subtotal: num(raw.subtotal),
  discountTotal: num(raw.totalDiscount),
  discountLabel: raw.discounts?.[0]?.label,
  discountIdNumber: raw.discounts?.[0]?.idNumber ?? undefined,
  discountHolder: raw.discounts?.[0]?.holderName ?? undefined,
  vatRemoved: num(raw.vatRemoved ?? 0),
  vatExemptSales: num(raw.vatExemptSales ?? 0),
  payments: (raw.payments ?? []).map(toPayment),
  total: num(raw.totalAmount),
  timestamp: raw.createdAt,
  issuedAt: raw.issuedAt ?? undefined,
  returnNumber: raw.returnNumber ?? undefined,
});

const toRefund = (raw: RawRefund): Refund => ({
  id: raw.id,
  transactionId: raw.transactionId,
  branchId: raw.branchId,
  saleNumber: raw.saleNumber ?? '',
  salePayments: (raw.salePayments ?? []).map(toPayment),
  kind: raw.kind ?? 'refund',
  returnNumber: raw.returnNumber ?? '',
  terminalId: raw.returnTerminalId ?? '',
  amount: num(raw.refundAmount),
  vatableAmount: num(raw.vatableAmount ?? 0),
  vatAmount: num(raw.vatAmount ?? 0),
  vatExemptAmount: num(raw.vatExemptAmount ?? 0),
  reason: raw.reasonLabel ?? '',
  notes: raw.notes ?? '',
  requestedBy: raw.initiatedByName ?? '',
  approvedBy: raw.approvedByName ?? '',
  payments: (raw.payments ?? []).map(toPayment),
  createdAt: raw.createdAt,
  completedAt: raw.completedAt ?? '',
  status: raw.status as RefundStatus,
  items: (raw.items ?? []).map(({ lineTotal, ...item }) => ({ ...item, amount: num(lineTotal) })),
});

const toSession = (raw: RawSession): PosSession => ({
  id: raw.id,
  branchId: raw.branchId,
  branchName: raw.branch?.name ?? '',
  employeeId: raw.employeeId,
  employeeName: raw.employee ? `${raw.employee.firstName} ${raw.employee.lastName}`.trim() : '',
  openedAt: raw.openedAt,
  closedAt: raw.closedAt ?? undefined,
  status: raw.status === 'closed' ? 'closed' : 'open',
});

const BUSINESS_HOURS_AHEAD = 8; // Asia/Manila (UTC+8, no DST) - matches BusinessZone on the POS app

/** Wall-clock "now" in the business zone, carried on a fake UTC date. */
const businessNow = (): Date => new Date(Date.now() + BUSINESS_HOURS_AHEAD * 3_600_000);

/** Business-day start/end as true UTC instants, independent of the browser's timezone. */
const businessDayBounds = (d: Date): { start: Date; end: Date } => {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  const shift = -BUSINESS_HOURS_AHEAD * 3_600_000;
  return {
    start: new Date(Date.UTC(y, m, day) + shift),
    end: new Date(Date.UTC(y, m, day, 23, 59, 59, 999) + shift),
  };
};

const dayBoundsFromString = (date: string): { start: Date; end: Date } => {
  const [y, m, d] = date.split('-').map(Number);
  return businessDayBounds(new Date(Date.UTC(y, m - 1, d)));
};

const buildDateRange = (filters: TransactionFilters): { dateFrom?: string; dateTo?: string } => {
  const now = businessNow();
  if (filters.range === 'today') {
    const b = businessDayBounds(now);
    return { dateFrom: b.start.toISOString(), dateTo: b.end.toISOString() };
  }
  if (filters.range === 'week') {
    const week = new Date(now);
    week.setUTCDate(week.getUTCDate() - 6);
    const from = businessDayBounds(week);
    const to = businessDayBounds(now);
    return { dateFrom: from.start.toISOString(), dateTo: to.end.toISOString() };
  }
  if (filters.range === 'month') {
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const from = businessDayBounds(monthStart);
    const to = businessDayBounds(now);
    return { dateFrom: from.start.toISOString(), dateTo: to.end.toISOString() };
  }
  const from = filters.startDate ? dayBoundsFromString(filters.startDate).start.toISOString() : undefined;
  const to = filters.endDate ? dayBoundsFromString(filters.endDate).end.toISOString() : undefined;
  return { dateFrom: from, dateTo: to };
};

export const fetchTransactionsPage = async (
  page: number,
  filters: TransactionFilters,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<Transaction>> => {
  const { dateFrom, dateTo } = buildDateRange(filters);
  const params = new URLSearchParams();
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  if (filters.branchId) params.set('branch_id', filters.branchId); // WEB-01 / POS-BE-04
  params.set('page', String(page));
  params.set('limit', String(limit));
  params.set('sortDirection', 'desc');
  const data = await apiRequest<{ transactions: RawTransaction[] }>(
    `/transaction/sales?${params.toString()}`,
  );
  const transactions = (data.transactions ?? []).map(toTransaction);
  return toServerPage<Transaction>({ ...data, transactions }, 'transactions');
};

// CSV export: every transaction matching the filters, not only the page on screen.
// Refuses (no partial file) when the period has more than maxRows transactions.
const EXPORT_PAGE_SIZE = 100; // the API's maximum page size

export const fetchAllTransactions = async (filters: TransactionFilters, maxRows: number): Promise<Transaction[]> => {
  const all: Transaction[] = [];
  for (let page = 1; ; page += 1) {
    const { items, total } = await fetchTransactionsPage(page, filters, EXPORT_PAGE_SIZE);
    if (page === 1 && total > maxRows) {
      throw new Error(
        `Too many transactions to export (${total.toLocaleString()}, limit ${maxRows.toLocaleString()}). Choose a shorter date range.`,
      );
    }
    all.push(...items);
    if (items.length < EXPORT_PAGE_SIZE || all.length >= total) break;
  }
  return all;
};

export const fetchTransactionById = async (id: string): Promise<Transaction> => {
  const data = await apiRequest<RawTransaction>(`/transaction/sales/${id}`);
  return toTransaction(data);
};

/** Every refund still waiting for approval or payout, oldest first, whatever its date. */
export const fetchWaitingRefunds = async (branchId?: string): Promise<Refund[]> => {
  const params = new URLSearchParams({ status: 'pending_approval,approved', limit: '100', sortDirection: 'asc' });
  if (branchId) params.set('branch_id', branchId);
  const data = await apiRequest<{ refunds: RawRefund[] }>(`/refund/refunds?${params.toString()}`);
  return (data.refunds ?? []).map(toRefund);
};

export const fetchSaleRefunds = async (transactionId: string): Promise<Refund[]> => {
  const params = new URLSearchParams({ transaction_id: transactionId, limit: '100' });
  const data = await apiRequest<{ refunds: RawRefund[] }>(`/refund/refunds?${params.toString()}`);
  return (data.refunds ?? []).map(toRefund);
};

export const fetchRefundsPage = async (
  page: number,
  filters: TransactionFilters,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<Refund>> => {
  const { dateFrom, dateTo } = buildDateRange(filters);
  const params = new URLSearchParams();
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  if (filters.branchId) params.set('branch_id', filters.branchId); // WEB-01 / POS-BE-04
  params.set('page', String(page));
  params.set('limit', String(limit));
  params.set('sortDirection', 'desc');
  const data = await apiRequest<{ refunds: RawRefund[] }>(`/refund/refunds?${params.toString()}`);
  const refunds = (data.refunds ?? []).map(toRefund);
  return toServerPage<Refund>({ ...data, refunds }, 'refunds');
};

/** The day in Manila, YYYY-MM-DD. */
const manilaDay = (iso: string): string => new Date(Date.parse(iso) + 8 * 60 * 60_000).toISOString().slice(0, 10);

export const fetchPrescriptionsPage = async (
  page: number,
  filters: TransactionFilters,
  search: string,
  limit: number = SERVER_PAGE_SIZE,
): Promise<ServerPage<Prescription>> => {
  const { dateFrom, dateTo } = buildDateRange(filters);
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (dateFrom) params.set('date_from', manilaDay(dateFrom));
  if (dateTo) params.set('date_to', manilaDay(dateTo));
  if (filters.branchId) params.set('branch_id', filters.branchId);
  if (search) params.set('search', search);
  const data = await apiRequest<{ prescriptions: Prescription[] }>(`/transaction/sales/prescriptions?${params.toString()}`);
  return toServerPage<Prescription>(data, 'prescriptions');
};

export const createRefund = async (input: CreateRefundInput): Promise<{ id: string; status: RefundStatus }> => {
  const data = await apiRequest<{ id: string; status: RefundStatus }>('/refund/refunds', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  invalidateTransactionsCache();
  return { id: data.id, status: data.status };
};

export const approveRefund = async (id: string, approvedBy: string, approvedByName: string): Promise<void> => {
  await apiRequest<unknown>(`/refund/refunds/${id}/approve`, {
    method: 'PATCH',
    body: JSON.stringify({ approvedBy, approvedByName }),
  });
  invalidateTransactionsCache();
};

export const denyRefund = async (id: string, approvedBy: string, approvedByName: string): Promise<void> => {
  await apiRequest<unknown>(`/refund/refunds/${id}/deny`, {
    method: 'PATCH',
    body: JSON.stringify({ approvedBy, approvedByName }),
  });
  invalidateTransactionsCache();
};

export interface Payout {
  paymentMethodId: string;
  paymentMethodName: string;
  amount: number;
  referenceNumber?: string;
}

/** Ends an approved refund, which gives it its return number. A return without money has no payout. */
export const completeRefund = async (id: string, payout?: Payout): Promise<Refund> => {
  const data = await apiRequest<RawRefund>(`/refund/refunds/${id}/complete`, {
    method: 'PATCH',
    body: JSON.stringify(payout ?? {}),
  });
  invalidateTransactionsCache();
  return toRefund(data);
};

export const createSale = async (input: CreateSaleInput): Promise<Transaction> => {
  if (!input.sessionId) throw new Error('Open a shift before recording a sale');
  const subtotal = Math.round(input.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) * 100) / 100;
  const totalAmount = Math.round((subtotal - input.totalDiscount) * 100) / 100;
  const data = await apiRequest<RawTransaction>('/transaction/sales', {
    method: 'POST',
    body: JSON.stringify({
      clientId: input.clientId ?? crypto.randomUUID(),
      branchId: input.branchId,
      sessionId: input.sessionId,
      employeeId: input.employeeId,
      employeeName: input.employeeName,
      customerName: input.customerName,
      subtotal,
      totalDiscount: input.totalDiscount,
      totalAmount,
      status: 'completed',
      items: input.items.map((i) => ({
        productVariantId: i.variantId,
        productName: i.productName,
        variantLabel: i.variantLabel,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: Math.round(i.unitPrice * i.quantity * 100) / 100,
      })),
      payments: [{ paymentMethodId: input.paymentMethodId, paymentMethodName: input.paymentMethodName, amount: totalAmount }],
    }),
  });
  invalidateTransactionsCache();
  return toTransaction(data);
};

export const openSession = async (branchId: string, employeeId: string): Promise<PosSession> => {
  const data = await apiRequest<RawSession>('/identity/sessions', {
    method: 'POST',
    body: JSON.stringify({ branchId, employeeId }),
  });
  invalidateCache('GET /identity/sessions');
  return toSession(data);
};

export const closeSession = async (id: string): Promise<PosSession> => {
  const data = await apiRequest<RawSession>(`/identity/sessions/${id}/close`, { method: 'PATCH' });
  invalidateCache('GET /identity/sessions');
  return toSession(data);
};

export const fetchSessions = async (): Promise<PosSession[]> => {
  const data = await apiRequest<RawSession[]>('/identity/sessions/active', CACHE_OPTIONS);
  return (Array.isArray(data) ? data : []).map(toSession);
};

export const fetchSessionSummary = async (id: string): Promise<SessionSummary> => {
  return apiRequest<SessionSummary>(`/identity/sessions/${id}/summary`, CACHE_OPTIONS);
};