import { useState, useCallback, useMemo } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import type { Refund, RefundDraft, Transaction, TransactionDateRange, TransactionFilters } from '../models/transactionTypes';
import type { Branch } from '../../../shared/models/branchTypes';
import {
  fetchTransactions,
  fetchTransactionsPage,
  fetchAllTransactions,
  fetchRefunds,
  fetchRefundsPage,
  createRefund,
  approveRefund,
  denyRefund,
  completeRefund,
} from '../models/transactionsApi';
import type { ReasonCode, PaymentMethod } from '../../configuration/models/configTypes';
import { fetchReasonCodes, fetchPaymentMethods } from '../../configuration/models/configApi';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { useAuth } from '../../auth/hooks/useAuth';
import { formatAmount } from '../../../shared/utils/formatCurrency';
import { notifySuccess, notifyError } from '../../../shared/utils/notify';
import { downloadTextFile } from '../../../shared/utils/downloadFile';
import {
  transactionsToCsv,
  transactionsCsvFileName,
  exportRangeError,
  EXPORT_MAX_ROWS,
} from '../models/transactionsCsv';

const HISTORY_PAGE_SIZE = 20;

const EMPTY_BRANCHES: Branch[] = [];
const EMPTY_REFUNDS: Refund[] = [];
const EMPTY_REASONS: ReasonCode[] = [];
const EMPTY_PAYMENTS: PaymentMethod[] = [];

export const useTransactionsViewModel = () => {
  const { session } = useAuth();
  const [range, setRange] = useState<TransactionDateRange>('today');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  // WEB-01: branch filter ('' = all branches the user can see)
  const [branchId, setBranchId] = useState<string>('');

  const filters: TransactionFilters = { range, startDate, endDate, branchId };
  const paginationOptions = {
    fetchSize: HISTORY_PAGE_SIZE,
    deps: [range, startDate, endDate, branchId],
    refetchInterval: 90_000,
    showPendingPage: true,
  };
  const txPage = useServerPagination(
    (page) => fetchTransactionsPage(page, filters, HISTORY_PAGE_SIZE),
    HISTORY_PAGE_SIZE,
    { ...paginationOptions, queryKey: ['transactions', range, startDate, endDate, branchId, String(HISTORY_PAGE_SIZE)] },
  );
  const refundPage = useServerPagination(
    (page) => fetchRefundsPage(page, filters, HISTORY_PAGE_SIZE),
    HISTORY_PAGE_SIZE,
    { ...paginationOptions, queryKey: ['refunds', range, startDate, endDate, branchId, String(HISTORY_PAGE_SIZE)] },
  );

  // Sales change often: keep them fresh for 30 s; reference lists use the 5 min default.
  const filterKey = `${range}|${startDate}|${endDate}|${branchId}`;
  const salesQuery = useResource(`/transaction/sales?all=${filterKey}`, () => fetchTransactions(filters), { staleTime: 30_000 });
  const refundsQuery = useResource(`/refund/refunds?all=${filterKey}`, () => fetchRefunds(filters), { staleTime: 30_000 });
  const branchesQuery = useResource('/identity/branches', fetchBranches);
  const reasonsQuery = useResource('/reference/reason-codes', fetchReasonCodes);
  const paymentsQuery = useResource('/reference/payment-methods', fetchPaymentMethods);

  const branches: Branch[] = branchesQuery.data ?? EMPTY_BRANCHES;
  const refunds: Refund[] = refundsQuery.data ?? EMPTY_REFUNDS;
  const reasonCodes: ReasonCode[] = reasonsQuery.data ?? EMPTY_REASONS;
  const paymentMethods: PaymentMethod[] = paymentsQuery.data ?? EMPTY_PAYMENTS;
  const transactions: Transaction[] = useMemo(() => {
    const branchMap = new Map(branches.map((b) => [b.id, b.name]));
    return (salesQuery.data ?? []).map((t) => ({ ...t, branchName: t.branchName || branchMap.get(t.branchId) || '' }));
  }, [salesQuery.data, branches]);
  const isLoading = salesQuery.isPending || refundsQuery.isPending || branchesQuery.isPending;
  const refundReasons = reasonCodes.filter((reason) => reason.type === 'refund' && reason.isActive);
  const [actionError, setError] = useState<string | null>(null);
  const error = actionError ?? errorMessage(salesQuery.error ?? refundsQuery.error ?? branchesQuery.error);

  const { refetch: refetchSales } = salesQuery;
  const { refetch: refetchRefunds } = refundsQuery;
  const load = useCallback(async () => {
    await Promise.all([refetchSales(), refetchRefunds()]);
  }, [refetchSales, refetchRefunds]);

  const applyCustomDateRange = (start: Date | null, end: Date | null): string | null => {
    if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return 'Select a valid start date and end date.';
    }
    const toDateString = (date: Date): string =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const from = toDateString(start);
    const to = toDateString(end);
    if (from > to) return 'End date must be on or after start date.';
    setStartDate(from);
    setEndDate(to);
    setRange('custom');
    return null;
  };

  const run = async (action: () => Promise<unknown>, successMessage: string) => {
    try {
      setError(null);
      await action();
      notifySuccess(successMessage);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      throw err;
    }
  };

  const submitRefund = async (tx: Transaction, draft: RefundDraft) => {
    const amount = Number(draft.amount);
    if (!Number.isFinite(amount) || amount < 0.01 || amount > tx.total) {
      throw new Error(`Amount must be between 0.01 and ${formatAmount(tx.total)}`);
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(draft.amount)) {
      throw new Error('Enter an amount with up to two decimal places');
    }
    const reason = refundReasons.find(({ id }) => id === draft.reasonId);
    if (!reason) {
      throw new Error('Select a reason');
    }
    await createRefund({
      transactionId: tx.id,
      amount,
      reasonId: reason.id,
      originalClientId: tx.clientId ?? tx.id,
      branchId: tx.branchId,
      sessionId: tx.sessionId ?? '',
      employeeId: tx.employeeId ?? '',
      employeeName: tx.employeeName ?? '',
      initiatedBy: session?.userId ?? '',
      initiatedByName: session ? `${session.firstName} ${session.lastName}`.trim() : '',
      subtotal: tx.subtotal,
      discountTotal: tx.discountTotal,
      reasonLabel: reason.name,
      refundType: 'full',
      refundItems: tx.items.map((item) => ({
        transactionItemId: item.id ?? '',
        productVariantId: item.productVariantId ?? item.productId ?? '',
        productName: item.productName,
        variantLabel: item.variantSku,
        unitPrice: item.unitPrice,
        quantityReturned: item.quantity,
        refundAmount: Math.round(item.unitPrice * item.quantity * 100) / 100,
        restock: true,
      })),
    });
    notifySuccess('Refund submitted for approval');
    void load();
  };

  // Export uses the same date filter as the table (Today / Week / Month / Custom range).
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const exportTransactionsCsv = async () => {
    const rangeError = exportRangeError(filters);
    if (rangeError) {
      notifyError(new Error(rangeError));
      return;
    }
    setIsExporting(true);
    try {
      const rows = await fetchAllTransactions(filters, EXPORT_MAX_ROWS);
      if (rows.length === 0) {
        notifyError(new Error('No transactions to export for this period'));
        return;
      }
      const branchName = branches.find((b) => b.id === branchId)?.name;
      downloadTextFile(transactionsToCsv(rows), transactionsCsvFileName(filters, branchName));
      notifySuccess(`Exported ${rows.length} transaction${rows.length === 1 ? '' : 's'}`);
    } catch (err) {
      notifyError(err, 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleApproveRefund = (id: string, approvedByName: string) =>
    run(() => approveRefund(id, session?.userId ?? '', approvedByName), 'Refund approved');

  const handleDenyRefund = (id: string, approvedByName: string) =>
    run(() => denyRefund(id, session?.userId ?? '', approvedByName), 'Refund denied');

  const handleCompleteRefund = (id: string, paymentMethodId: string, paymentMethodName: string, amount: number) =>
    run(() => completeRefund(id, paymentMethodId, paymentMethodName, amount), 'Refund completed');

  return {
    range,
    setRange,
    startDate,
    endDate,
    applyCustomDateRange,
    branchId,
    setBranchId,
    branches,
    transactions,
    refunds,
    txPage,
    refundPage,
    refundReasons,
    paymentMethods,
    isLoading,
    error,
    refresh: load,
    createRefund: submitRefund,
    approveRefund: handleApproveRefund,
    denyRefund: handleDenyRefund,
    completeRefund: handleCompleteRefund,
    isExporting,
    exportTransactionsCsv,
  };
};
