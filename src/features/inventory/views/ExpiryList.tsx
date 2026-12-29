import { useState } from 'react';
import ErrorState from '../../../shared/components/ErrorState';
import LoadingButton from '../../../shared/components/LoadingButton';
import Modal from '../../../shared/components/Modal';
import Pagination from '../../../shared/components/Pagination';
import Select from '../../../shared/components/Select';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import TableLoadingState from '../../../shared/components/TableLoadingState';
import { sanitizeInteger } from '../../../shared/utils/numeric';
import { formatExpiry } from '../../../shared/utils/formatExpiry';
import type { BatchStatus, InventoryBatch, RemoveBatchInput } from '../models/inventoryTypes';
import { useExpiryList } from '../viewModels/useExpiryList';

const FILTERS: { value: BatchStatus; label: string; empty: string }[] = [
  { value: 'all', label: 'All', empty: 'No stock with an expiry date yet. Enter the date when stock comes in.' },
  { value: 'expired', label: 'Expired', empty: 'Nothing is expired' },
  { value: 'soon', label: 'Next 90 days', empty: 'Nothing expires in the next 90 days' },
];

const daysText = (days: number): string => {
  if (days < 0) return `Expired ${-days} day${days === -1 ? '' : 's'} ago`;
  if (days === 0) return 'Last day today';
  return `${days} day${days === 1 ? '' : 's'} left`;
};
const chip = (days: number): string =>
  days < 0 ? 'bg-error/10 text-error' : days <= 90 ? 'bg-warning/10 text-warning' : 'bg-success-light text-success';

type Reason = { id: string; name: string };

const RemoveBatchForm: React.FC<{ batch: InventoryBatch; reasons: Reason[]; onRemove: (input: RemoveBatchInput) => Promise<void>; onClose: () => void }> = ({
  batch, reasons, onRemove, onClose,
}) => {
  const [quantity, setQuantity] = useState(String(batch.quantity));
  const [reasonId, setReasonId] = useState((batch.daysLeft < 0 && reasons.find((r) => /expir/i.test(r.name))?.id) || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(quantity);
    if (n < 1 || n > batch.quantity) return setError(`Enter 1 to ${batch.quantity}`);
    if (!reasonId) return setError('Select a reason');
    setBusy(true);
    setError(null);
    try {
      await onRemove({ batch, quantity: n, reasonId });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove it');
      setBusy(false);
    }
  };

  return (
    <Modal title="Remove from stock" size="sm" onClose={onClose}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <p className="text-sm text-ink-secondary">
          <span className="font-semibold text-ink-primary">{batch.productName} {batch.variantLabel}</span>
          <br />
          {batch.batchNumber ? `Batch ${batch.batchNumber} · ` : ''}{formatExpiry(batch.expiryDate)} · {batch.branchName}
        </p>
        <label className="block text-sm text-ink-secondary">
          Pieces to remove (has {batch.quantity})
          <input value={quantity} inputMode="numeric" onChange={(e) => setQuantity(sanitizeInteger(e.target.value))}
            className="mt-1 w-full rounded-md border border-line px-3 py-2 text-ink-primary" />
        </label>
        <div>
          <span className="block text-sm text-ink-secondary">Reason</span>
          <Select value={reasonId} onChange={setReasonId} options={reasons.map((r) => ({ value: r.id, label: r.name }))}
            placeholder="Select reason" title="Reason" className="mt-1 w-full" overlay />
        </div>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <LoadingButton loading={busy} loadingLabel="Removing…">Remove from stock</LoadingButton>
      </form>
    </Modal>
  );
};

/** Which stock expires when, the earliest first. */
const ExpiryList: React.FC<{ branchId: string; showBranch: boolean; reasons: Reason[]; onChanged: () => void }> = ({ branchId, showBranch, reasons, onChanged }) => {
  const { status, setStatus, page, counts, remove } = useExpiryList(branchId);
  const [removing, setRemoving] = useState<InventoryBatch | null>(null);

  if (page.error) return <ErrorState message={page.error} onRetry={() => page.refetch()} />;
  const headers = ['Expires', 'Product', ...(showBranch ? ['Branch'] : []), 'Batch', 'Pieces', ''];

  return (
    <div className="rounded-lg border border-line bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink-primary">Stock by expiry date</h2>
        <div role="group" aria-label="Show" className="inline-flex items-center gap-1 rounded-lg border border-line p-1">
          {FILTERS.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
              className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                status === value ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
              }`}>
              {label}{counts ? ` (${counts[value]})` : ''}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        {page.loading || page.pageLoading ? (
          <TableLoadingState columns={headers.length} />
        ) : page.items.length === 0 ? (
          <TableEmptyState message={FILTERS.find((f) => f.value === status)!.empty} />
        ) : (
          <table className="w-full text-base">
            <thead>
              <tr className="border-b border-line bg-canvas">
                {headers.map((h) => (
                  <th key={h} className={`py-3 pr-4 font-semibold text-ink-muted first:pl-4 ${h === 'Pieces' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.items.map((b) => (
                <tr key={b.id} className="border-b border-line transition-colors last:border-0 hover:bg-canvas">
                  <td className="whitespace-nowrap py-3 pl-4 pr-4">
                    <p className="text-ink-primary">{formatExpiry(b.expiryDate)}</p>
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${chip(b.daysLeft)}`}>{daysText(b.daysLeft)}</span>
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-ink-primary">{b.productName} {b.variantLabel}</p>
                    <p className="text-xs text-ink-muted">{[b.genericName, b.sku].filter(Boolean).join(' · ')}</p>
                  </td>
                  {showBranch && <td className="py-3 pr-4 text-ink-secondary">{b.branchName}</td>}
                  <td className="py-3 pr-4 text-ink-secondary">{b.batchNumber || '—'}</td>
                  <td className="py-3 pr-4 text-right tabular-nums text-ink-primary">{b.quantity}</td>
                  <td className="py-3 pr-4 text-right">
                    <button type="button" className="rounded-md border border-line px-3 py-1.5 text-sm text-ink-secondary hover:bg-canvas" onClick={() => setRemoving(b)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {page.totalCount > 0 && (
        <Pagination page={page.page} totalPages={page.totalPages} onPageChange={page.goToPage} totalCount={page.totalCount}
          pageStart={page.pageStart} pageEnd={page.pageEnd} loading={page.pageLoading} />
      )}
      {removing && (
        <RemoveBatchForm batch={removing} reasons={reasons} onClose={() => setRemoving(null)}
          onRemove={async (input) => { await remove(input); onChanged(); }} />
      )}
    </div>
  );
};

export default ExpiryList;
