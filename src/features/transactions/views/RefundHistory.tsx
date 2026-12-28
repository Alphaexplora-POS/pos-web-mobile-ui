import Pagination from '../../../shared/components/Pagination';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import TableLoadingState from '../../../shared/components/TableLoadingState';
import ViewportTable from '../../../shared/components/ViewportTable';
import { formatAmount } from '../../../shared/utils/formatCurrency';
import type { PaymentLine, Refund } from '../models/transactionTypes';
import { KIND_NAMES } from '../models/returnSlip';
import type { useTransactionsViewModel } from '../viewModels/useTransactionsViewModel';
import { refundStatus } from './refundStatus';

const HEADERS = ['Return No.', 'Invoice No.', 'Items', 'Amount', 'Reason', 'Asked by', 'Approved by', 'Status', 'Date', ''];

/** e.g. "Cash" or "GCash (REF-1)". */
const payoutText = ({ method, reference }: PaymentLine): string => method + (reference ? ` (${reference})` : '');

const RefundRow: React.FC<{ refund: Refund; onSlip: () => void }> = ({ refund: r, onSlip }) => {
  const { label, chip } = refundStatus(r);
  return (
    <tr className="border-b border-line align-top text-ink-secondary last:border-0 hover:bg-canvas transition-colors">
      <td className="whitespace-nowrap py-3.5 pl-4 pr-4">
        <span className="block font-medium text-ink-primary">{r.returnNumber || '—'}</span>
        <span className="block text-xs text-ink-muted">{KIND_NAMES[r.kind]}</span>
      </td>
      <td className="py-3.5 pr-4">{r.saleNumber || '—'}</td>
      <td className="py-3.5 pr-4">{r.items.map((i) => `${i.quantity} × ${i.productName}`).join(', ')}</td>
      <td className="whitespace-nowrap py-3.5 pr-4">
        <span className="block font-semibold text-ink-primary">{formatAmount(r.amount)}</span>
        {r.vatAmount > 0 && <span className="block text-xs text-ink-muted">VAT {formatAmount(r.vatAmount)}</span>}
      </td>
      <td className="py-3.5 pr-4">{r.reason || '—'}</td>
      <td className="py-3.5 pr-4">{r.requestedBy || '—'}</td>
      <td className="py-3.5 pr-4">{(r.status !== 'denied' && r.approvedBy) || '—'}</td>
      <td className="py-3.5 pr-4">
        <span className={`inline-block rounded px-3 py-1 text-sm ${chip}`}>{[label, ...r.payments.map(payoutText)].join(' · ')}</span>
      </td>
      <td className="py-3.5 pr-4">{new Date(r.createdAt).toLocaleString()}</td>
      <td className="whitespace-nowrap py-3.5 pr-4">
        {r.status === 'completed' && (
          <button type="button" onClick={onSlip} className="text-sm font-medium text-brand hover:underline">Return slip</button>
        )}
      </td>
    </tr>
  );
};

/** Every refund, exchange and return of the chosen period. */
const RefundHistory: React.FC<{
  page: ReturnType<typeof useTransactionsViewModel>['refundPage'];
  onSlip: (refund: Refund) => void;
}> = ({ page, onSlip }) => (
  <div className="bg-white rounded-lg border border-line p-6">
    <h2 className="text-lg font-semibold text-ink-primary mb-4">All refunds and returns in this period</h2>
    <ViewportTable>
      <div className="flex-1 overflow-x-auto" aria-busy={page.pageLoading}>
        {page.loading || page.pageLoading ? (
          <TableLoadingState columns={HEADERS.length} />
        ) : page.items.length === 0 ? (
          <TableEmptyState message="No refunds or returns in this period" />
        ) : (
          <table className="w-full text-base">
            <thead>
              <tr className="bg-canvas border-b border-line">
                {HEADERS.map((h) => <th key={h} className="py-3 pr-4 text-left font-semibold text-ink-muted first:pl-4">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {page.items.map((r) => <RefundRow key={r.id} refund={r} onSlip={() => onSlip(r)} />)}
            </tbody>
          </table>
        )}
      </div>
      {page.totalCount > 0 && (
        <Pagination page={page.page} totalPages={page.totalPages} onPageChange={page.goToPage} totalCount={page.totalCount}
          pageStart={page.pageStart} pageEnd={page.pageEnd} loading={page.pageLoading} />
      )}
    </ViewportTable>
  </div>
);

export default RefundHistory;
