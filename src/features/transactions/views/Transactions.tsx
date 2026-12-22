import { useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import LoadingButton from '../../../shared/components/LoadingButton';
import Spinner from '../../../shared/components/Spinner';
import type { RefundDraft, RefundStatus } from '../models/transactionTypes';
import { useTransactionsViewModel } from '../viewModels/useTransactionsViewModel';
import TransactionDetail from './TransactionDetail';
import PageLayout from '../../../shared/components/PageLayout';
import Modal from '../../../shared/components/Modal';
import { TransactionsSkeleton } from '../../../shared/components/Skeletons';
import ErrorState from '../../../shared/components/ErrorState';
import { formatAmount } from '../../../shared/utils/formatCurrency';
import Select from '../../../shared/components/Select';
import { useAuth } from '../../../features/auth/hooks/useAuth';
import { useRole } from '../../../shared/hooks/useRole';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import TableLoadingState from '../../../shared/components/TableLoadingState';
import Pagination from '../../../shared/components/Pagination';
import { useUrlSection } from '../../../shared/hooks/useUrlSection';
import ViewportTable from '../../../shared/components/ViewportTable';

const statusChip: Record<RefundStatus, string> = {
  pending_approval: 'bg-warning/10 text-warning',
  approved: 'bg-brand-light text-brand',
  denied: 'bg-error/10 text-error',
  completed: 'bg-success-light text-success',
};

const CustomDateRangeForm: React.FC<{
  startDate: string;
  endDate: string;
  active: boolean;
  onApply: (start: Date | null, end: Date | null) => string | null;
}> = ({ startDate, endDate, active, onApply }) => {
  const [start, setStart] = useState<Date | null>(() => startDate ? new Date(`${startDate}T00:00:00`) : null);
  const [end, setEnd] = useState<Date | null>(() => endDate ? new Date(`${endDate}T00:00:00`) : null);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex w-full flex-wrap items-center gap-2 rounded-lg bg-canvas p-1 lg:w-auto"
      onSubmit={(event) => {
        event.preventDefault();
        setError(onApply(start, end));
      }}
    >
      <span className={`rounded-md px-3 py-1.5 text-sm font-medium ${active ? 'bg-brand text-white' : 'text-ink-secondary'}`}>
        Custom range
      </span>
      <label htmlFor="transaction-start-date" className="sr-only">Start date</label>
      <DatePicker
        id="transaction-start-date"
        selected={start}
        onChange={(date: Date | null) => setStart(date)}
        selectsStart
        startDate={start}
        endDate={end}
        maxDate={end ?? undefined}
        dateFormat="MMM d, yyyy"
        placeholderText="Start date"
        showYearDropdown
        showMonthDropdown
        dropdownMode="select"
        portalId="transaction-date-picker"
        popperClassName="!z-[60]"
        required
        wrapperClassName="w-36 max-w-full"
        className="w-full rounded-md border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink-secondary hover:border-line-strong focus:outline-none focus:border-brand"
      />
      <span aria-hidden="true" className="text-ink-muted">–</span>
      <label htmlFor="transaction-end-date" className="sr-only">End date</label>
      <DatePicker
        id="transaction-end-date"
        selected={end}
        onChange={(date: Date | null) => setEnd(date)}
        selectsEnd
        startDate={start}
        endDate={end}
        minDate={start ?? undefined}
        dateFormat="MMM d, yyyy"
        placeholderText="End date"
        showYearDropdown
        showMonthDropdown
        dropdownMode="select"
        portalId="transaction-date-picker"
        popperClassName="!z-[60]"
        required
        wrapperClassName="w-36 max-w-full"
        className="w-full rounded-md border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink-secondary hover:border-line-strong focus:outline-none focus:border-brand"
      />
      <button type="submit" disabled={!start || !end} className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50">Apply</button>
      {error && <p role="alert" className="basis-full px-3 py-1 text-sm text-error">{error}</p>}
    </form>
  );
};

const NewRefundForm: React.FC<{
  maxAmount: number;
  reasonCodes: { id: string; name: string }[];
  onSubmit: (draft: RefundDraft) => Promise<void>;
}> = ({ maxAmount, reasonCodes, onSubmit }) => {
  const [amount, setAmount] = useState(String(maxAmount));
  const [reasonId, setReasonId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ amount, reasonId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create refund');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="mt-4 border-t pt-4 space-y-3">
      <h4 className="font-semibold text-ink-primary">Process Refund</h4>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <label className="block text-sm text-ink-secondary">Amount</label>
          <input
            type="number"
            min="0.01"
            max={maxAmount}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </div>
        <div className="min-w-0 flex-1">
          <label className="block text-sm text-ink-secondary">Reason</label>
          <Select
            value={reasonId}
            onChange={(v) => setReasonId(v)}
            options={reasonCodes.map((r) => ({ value: r.id, label: r.name }))}
            placeholder="Select reason"
            className="mt-1 w-full"
            overlay
          />
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <LoadingButton loading={submitting} loadingLabel="Creating…">
        Create Refund
      </LoadingButton>
    </form>
  );
};

const RefundActions: React.FC<{
  status: RefundStatus;
  paymentMethods: { id: string; name: string }[];
  onApprove: () => Promise<void>;
  onDeny: () => Promise<void>;
  onComplete: (paymentMethodId: string, paymentMethodName: string) => Promise<void>;
}> = ({ status, paymentMethods, onApprove, onDeny, onComplete }) => {
  const [paymentMethodId, setPaymentMethodId] = useState(paymentMethods[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  if (status === 'pending_approval') {
    return (
      <div className="flex items-center gap-2">
        <button
          className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-md bg-success-light text-success transition-colors disabled:opacity-50"
          disabled={busy}
          onClick={() => run(onApprove)}
        >
          {busy && <Spinner />}
          Approve
        </button>
        <button
          className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-md bg-error/10 text-error transition-colors disabled:opacity-50"
          disabled={busy}
          onClick={() => run(onDeny)}
        >
          {busy && <Spinner />}
          Deny
        </button>
        {error && <span className="text-xs text-error">{error}</span>}
      </div>
    );
  }

  if (status === 'approved') {
    return (
      <div className="flex items-center gap-2">
        <Select
          value={paymentMethodId}
          onChange={(v) => setPaymentMethodId(v)}
          options={paymentMethods.map((m) => ({ value: m.id, label: m.name }))}
          className="w-40"
        />
        <button
          className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded bg-success-light text-success disabled:opacity-50"
          disabled={busy}
          onClick={() => {
            const method = paymentMethods.find((m) => m.id === paymentMethodId);
            run(() => onComplete(method?.id ?? '', method?.name ?? ''));
          }}
        >
          {busy && <Spinner />}
          Complete
        </button>
        {error && <span className="text-xs text-error">{error}</span>}
      </div>
    );
  }

  return null;
};

const Transactions: React.FC = () => {
  const vm = useTransactionsViewModel();
  const { txPage, refundPage } = vm;
  const { session } = useAuth();
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useUrlSection<'history' | 'refunds'>(
    'tab',
    'history',
    (v) => (v === 'refunds' ? 'refunds' : 'history'),
  );
  // Owner and area manager can refund / approve across branches (checked again on the server).
  const { isTenantWide: isOwner } = useRole();

  const selectedTx = txPage.items.find((t) => t.id === selectedTxId);
  const approvedByName = session ? `${session.firstName} ${session.lastName}`.trim() : 'Staff';

  const loading = (txPage.loading || refundPage.loading) && txPage.totalCount === 0 && refundPage.totalCount === 0;

  if (loading) return <TransactionsSkeleton />;
  const loadError = vm.error ?? (activeTab === 'history' ? txPage.error : refundPage.error);
  if (loadError) return <ErrorState message={loadError} onRetry={() => {
    void vm.refresh();
    txPage.refetch();
    refundPage.refetch();
  }} />;

  return (
    <PageLayout title="Transaction History">
      <div className="mb-6 bg-white rounded-lg border border-line p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-canvas p-1">
            {(['today', 'week', 'month'] as const).map((r) => (
              <button
                key={r}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  vm.range === r
                    ? 'bg-brand text-white'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-white'
                }`}
                onClick={() => vm.setRange(r)}
              >
                {r === 'today' ? 'Today' : r === 'week' ? 'Week' : 'Month'}
              </button>
            ))}
          </div>
          <CustomDateRangeForm
            startDate={vm.startDate}
            endDate={vm.endDate}
            active={vm.range === 'custom'}
            onApply={vm.applyCustomDateRange}
          />
          {/* WEB-01: Owner / Area Manager can narrow the history to one branch */}
          {isOwner && vm.branches.length > 1 && (
            <div className="w-56">
              <Select
                value={vm.branchId}
                onChange={vm.setBranchId}
                options={[
                  { value: '', label: 'All branches' },
                  ...vm.branches.map((b) => ({ value: b.id, label: b.name })),
                ]}
                placeholder="All branches"
                title="Filter by branch"
              />
            </div>
          )}
        </div>
      </div>

      <div className="mb-6 inline-flex items-center gap-1 rounded-lg border border-line bg-white p-1">
        <button
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'history'
              ? 'bg-brand text-white'
              : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
          }`}
          onClick={() => setActiveTab('history')}
        >
          Transactions
        </button>
        <button
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'refunds'
              ? 'bg-brand text-white'
              : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
          }`}
          onClick={() => setActiveTab('refunds')}
        >
          Refund History
        </button>
      </div>

      {activeTab === 'history' ? (
        <div className="space-y-6">
          <div className="bg-white rounded-lg border border-line p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink-primary">
                Transactions
                <span className="ml-2 text-sm font-normal text-ink-muted">
                  {txPage.totalCount} found
                </span>
              </h2>
              <LoadingButton
                type="button"
                loading={vm.isExporting}
                loadingLabel="Exporting..."
                onClick={() => void vm.exportTransactionsCsv()}
                className="text-sm"
              >
                Export CSV
              </LoadingButton>
            </div>
            <ViewportTable>
              <div className="flex-1 overflow-x-auto" aria-busy={txPage.pageLoading}>
                {txPage.pageLoading ? (
                  <TableLoadingState columns={8} />
                ) : txPage.items.length === 0 ? (
                  <TableEmptyState message="No transactions in this period" />
                ) : (
                <table className="w-full text-base">
                  <thead>
                    <tr className="bg-canvas border-b border-line">
                      <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Branch</th>
                      <th className="py-3 text-left font-semibold text-ink-muted">Cashier</th>
                      <th className="py-3 text-left font-semibold text-ink-muted">Invoice No.</th>
                      <th className="py-3 text-left font-semibold text-ink-muted" title="Provisional Receipt No.">PR No.</th>
                      <th className="py-3 text-left font-semibold text-ink-muted">Items</th>
                      <th className="py-3 text-left font-semibold text-ink-muted">Payment</th>
                      <th className="py-3 text-left font-semibold text-ink-muted">Date</th>
                      <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txPage.items.map((t) => (
                      <tr
                        key={t.id}
                        className={`border-b border-line last:border-0 cursor-pointer transition-colors ${
                          selectedTxId === t.id ? 'bg-brand-light' : 'hover:bg-canvas'
                        }`}
                        onClick={() => setSelectedTxId(t.id)}
                      >
                        <td className="py-3.5 pl-4 font-medium text-ink-primary">{t.branchName}</td>
                        <td className="py-3.5 text-ink-secondary">{t.employeeName || '—'}</td>
                        <td className="py-3.5 text-ink-secondary">{t.orNumber || (t.manualInvoiceNumber ? `${t.manualInvoiceNumber} (manual)` : '—')}</td>
                        <td className="py-3.5 text-ink-secondary">{t.prNumber || '—'}</td>
                        <td className="py-3.5 text-ink-secondary">{t.items.length} items</td>
                        <td className="py-3.5 text-ink-secondary">{t.paymentMethod}</td>
                        <td className="py-3.5 text-ink-secondary">{new Date(t.timestamp).toLocaleString()}</td>
                        <td className="py-3.5 pr-4 font-semibold text-ink-primary whitespace-nowrap">
                          <span className={t.status === 'voided' ? 'line-through text-ink-muted' : ''}>{formatAmount(t.total)}</span>
                          {t.status === 'voided' && (
                            <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded bg-error/10 text-error">Voided</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                )}
              </div>
              {txPage.totalCount > 0 && (
                <Pagination
                  page={txPage.page}
                  totalPages={txPage.totalPages}
                  onPageChange={txPage.goToPage}
                  totalCount={txPage.totalCount}
                  pageStart={txPage.pageStart}
                  pageEnd={txPage.pageEnd}
                  loading={txPage.pageLoading}
                />
              )}
            </ViewportTable>
          </div>

          {selectedTx && (
            <Modal title="Transaction Details" size="lg" onClose={() => setSelectedTxId(null)}>
              <TransactionDetail transaction={selectedTx} />
              {isOwner && selectedTx.status !== 'voided' && (
                <NewRefundForm
                  maxAmount={selectedTx.total}
                  reasonCodes={vm.refundReasons}
                  onSubmit={async (input) => {
                    await vm.createRefund(selectedTx, input);
                    setSelectedTxId((current) => current === selectedTx.id ? null : current);
                    txPage.reset();
                    refundPage.reset();
                  }}
                />
              )}
            </Modal>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-line p-6">
          <h2 className="text-lg font-semibold text-ink-primary mb-4">Refund History</h2>
          <ViewportTable>
            <div className="flex-1 overflow-x-auto" aria-busy={refundPage.pageLoading}>
              {refundPage.pageLoading ? (
                <TableLoadingState columns={isOwner ? 7 : 6} />
              ) : refundPage.items.length === 0 ? (
                  <TableEmptyState message="No refunds in this period" />
                ) : (
              <table className="w-full text-base">
                <thead>
                  <tr className="bg-canvas border-b border-line">
                    <th className="py-3 pl-4 text-left font-semibold text-ink-muted">Refund</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Transaction</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Amount</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Reason</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Status</th>
                    <th className="py-3 text-left font-semibold text-ink-muted">Date</th>
                    {isOwner && <th className="py-3 pr-4 text-left font-semibold text-ink-muted">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {refundPage.items.map((r) => (
                    <tr key={r.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors align-top">
                      <td className="py-3.5 pl-4 font-mono text-sm">{r.id}</td>
                      <td className="py-3.5 font-mono text-sm">{r.transactionId}</td>
                      <td className="py-3.5 font-semibold text-ink-primary">{formatAmount(r.amount)}</td>
                      <td className="py-3.5">{r.reasonCode}</td>
                      <td className="py-3.5">
                        <span className={`text-sm px-3 py-1 rounded ${statusChip[r.status]}`}>
                          {r.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5">{new Date(r.refundedAt).toLocaleString()}</td>
                      {isOwner && (
                        <td className="py-3.5 pr-4">
                          <RefundActions
                            status={r.status}
                            paymentMethods={vm.paymentMethods}
                            onApprove={async () => {
                              await vm.approveRefund(r.id, approvedByName);
                              refundPage.reset();
                            }}
                            onDeny={async () => {
                              await vm.denyRefund(r.id, approvedByName);
                              refundPage.reset();
                            }}
                            onComplete={async (a, b) => {
                              await vm.completeRefund(r.id, a, b, r.amount);
                              txPage.reset();
                              refundPage.reset();
                            }}
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </div>
            {refundPage.totalCount > 0 && (
              <Pagination
                page={refundPage.page}
                totalPages={refundPage.totalPages}
                onPageChange={refundPage.goToPage}
                totalCount={refundPage.totalCount}
                pageStart={refundPage.pageStart}
                pageEnd={refundPage.pageEnd}
                loading={refundPage.pageLoading}
              />
            )}
            </ViewportTable>
        </div>
      )}
    </PageLayout>
  );
};

export default Transactions;
