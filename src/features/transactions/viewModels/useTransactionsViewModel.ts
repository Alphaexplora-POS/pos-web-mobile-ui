import { useState } from 'react';
import { useResource, errorMessage } from '../../../shared/hooks/useResource';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import type { Refund, RefundDraft, Transaction, TransactionDateRange, TransactionFilters } from '../models/transactionTypes';
import type { Branch } from '../../../shared/models/branchTypes';
import {
  fetchTransactionsPage,
  fetchAllTransactions,
  fetchRefundsPage,
  fetchWaitingRefunds,
  createRefund,
  approveRefund,
  denyRefund,
  completeRefund,
} from '../models/transactionsApi';
import type { ReasonCode, PaymentMethod } from '../../configuration/models/configTypes';
import { fetchReasonCodes, fetchPaymentMethods } from '../../configuration/models/configApi';
import { fetchBranches } from '../../../shared/models/branchesApi';
import { useAuth } from '../../auth/hooks/useAuth';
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
  const userName = session ? `${session.firstName} ${session.lastName}`.trim() : 'Staff';
  const [range, setRange] = useState<TransactionDateRange>('today');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  // WEB-01: branch filter ('' = all branches the user can see)
  const [branchId, setBranchId] = useState<string>('');

  const [searchText, setSearchText] = useState<string>('');
  const search = useDebounced(searchText.trim());

  const filters: TransactionFilters = { range, startDate, endDate, branchId };
  const saleFilters: TransactionFilters = { ...filters, search };
  const paginationOptions = {
    fetchSize: HISTORY_PAGE_SIZE,
    deps: [range, startDate, endDate, branchId],
    refetchInterval: 90_000,
    showPendingPage: true,
  };
  const txPage = useServerPagination(
    (page) => fetchTransactionsPage(page, saleFilters, HISTORY_PAGE_SIZE),
    HISTORY_PAGE_SIZE,
    {
      ...paginationOptions,
      deps: [...paginationOptions.deps, search],
      queryKey: ['transactions', range, startDate, endDate, branchId, search, String(HISTORY_PAGE_SIZE)],
    },
  );
  const refundPage = useServerPagination(
    (page) => fetchRefundsPage(page, filters, HISTORY_PAGE_SIZE),
    HISTORY_PAGE_SIZE,
    { ...paginationOptions, queryKey: ['refunds', range, startDate, endDate, branchId, String(HISTORY_PAGE_SIZE)] },
  );

  const waitingQuery = useResource(`/refund/refunds?waiting=${branchId}`, () => fetchWaitingRefunds(branchId), {
    staleTime: 15_000,
    refetchInterval: 60_000, // cashiers ask from the tablets
  });
  const branchesQuery = useResource('/identity/branches', fetchBranches);
  const reasonsQuery = useResource('/reference/reason-codes', fetchReasonCodes);
  const paymentsQuery = useResource('/reference/payment-methods', fetchPaymentMethods);

  const branches: Branch[] = branchesQuery.data ?? EMPTY_BRANCHES;
  const waitingRefunds: Refund[] = waitingQuery.data ?? EMPTY_REFUNDS;
  const reasonCodes: ReasonCode[] = reasonsQuery.data ?? EMPTY_REASONS;
  const paymentMethods: PaymentMethod[] = paymentsQuery.data ?? EMPTY_PAYMENTS;
  const refundReasons = reasonCodes.filter((reason) => reason.type === 'refund' && reason.isActive);
  const error = errorMessage(branchesQuery.error);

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

  const reloadRefunds = async () => {
    await Promise.all([waitingQuery.refetch(), refundPage.reset()]);
  };

  /**
   * Owner or area manager: asking for it is also approving it. The payout comes after. A return without money has no
   * payout, so it is completed at once and given back for its slip.
   */
  const refundSale = async (tx: Transaction, draft: RefundDraft): Promise<Refund | null> => {
    const returnOnly = draft.kind === 'return_only';
    const reason = refundReasons.find(({ id }) => id === draft.reasonId);
    if (!reason) throw new Error('Select a reason');
    const saved = await createRefund({
      ...draft,
      transactionId: tx.id,
      branchId: tx.branchId,
      sessionId: tx.sessionId ?? '',
      employeeId: tx.employeeId ?? '',
      employeeName: tx.employeeName || 'Cashier',
      initiatedBy: session?.userId ?? '',
      initiatedByName: userName,
      reasonLabel: reason.name,
    });
    let returned: Refund | null = null;
    try {
      if (saved.status === 'pending_approval') await approveRefund(saved.id, session?.userId ?? '', userName);
      if (returnOnly && saved.status !== 'completed') returned = await completeRefund(saved.id);
      notifySuccess(returnOnly ? 'Return completed' : 'Refund approved. Next: pay the customer.');
    } catch (err) {
      // It is saved, so it waits in the list; sending the form again would not help.
      const what = returnOnly ? 'The return is saved but not completed yet.' : 'The refund is saved but not approved yet.';
      notifyError(new Error(`${what} ${err instanceof Error ? err.message : ''}`.trim()));
    }
    await reloadRefunds();
    return returned;
  };

  const decideRefund = async (refund: Refund, approve: boolean) => {
    await (approve ? approveRefund : denyRefund)(refund.id, session?.userId ?? '', userName);
    const what = refund.kind === 'return_only' ? 'Return' : 'Refund';
    notifySuccess(approve ? `${what} approved` : `${what} denied`);
    await reloadRefunds();
  };

  const payRefund = async (refund: Refund, method: PaymentMethod, referenceNumber: string): Promise<Refund> => {
    const paid = await completeRefund(refund.id, {
      paymentMethodId: method.id,
      paymentMethodName: method.name,
      amount: refund.amount,
      referenceNumber: referenceNumber || undefined,
    });
    notifySuccess('Refund paid');
    await reloadRefunds();
    return paid;
  };

  /** The items are back and no money is given. */
  const completeReturn = async (refund: Refund): Promise<Refund> => {
    const returned = await completeRefund(refund.id);
    notifySuccess('Return completed');
    await reloadRefunds();
    return returned;
  };

  // Export uses the same filter as the table (Today / Week / Month / Custom range, or a number that was searched).
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const exportTransactionsCsv = async () => {
    const rangeError = exportRangeError(saleFilters);
    if (rangeError) {
      notifyError(new Error(rangeError));
      return;
    }
    setIsExporting(true);
    try {
      const rows = await fetchAllTransactions(saleFilters, EXPORT_MAX_ROWS);
      if (rows.length === 0) {
        notifyError(new Error(search ? 'No transactions to export with this number' : 'No transactions to export for this period'));
        return;
      }
      const branchName = branches.find((b) => b.id === branchId)?.name;
      downloadTextFile(transactionsToCsv(rows), transactionsCsvFileName(saleFilters, branchName));
      notifySuccess(`Exported ${rows.length} transaction${rows.length === 1 ? '' : 's'}`);
    } catch (err) {
      notifyError(err, 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  return {
    range,
    setRange,
    startDate,
    endDate,
    applyCustomDateRange,
    branchId,
    setBranchId,
    searchText,
    setSearchText,
    /** What the list on screen was searched for; '' when it follows the dates. */
    search,
    branches,
    waitingRefunds,
    waitingLoading: waitingQuery.isPending,
    waitingError: errorMessage(waitingQuery.error),
    txPage,
    refundPage,
    refundReasons,
    paymentMethods,
    error,
    refresh: () => void branchesQuery.refetch(),
    refundSale,
    decideRefund,
    payRefund,
    completeReturn,
    isExporting,
    exportTransactionsCsv,
  };
};
