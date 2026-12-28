import { useState } from 'react';
import LoadingButton from '../../../shared/components/LoadingButton';
import Pagination from '../../../shared/components/Pagination';
import Select from '../../../shared/components/Select';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import ViewportTable from '../../../shared/components/ViewportTable';
import type { Branch } from '../../../shared/models/branchTypes';
import { LOG_TYPES, type useStockLog } from '../viewModels/useStockLog';

interface StockLogProps {
  log: ReturnType<typeof useStockLog>;
  /** The branches to pick from; empty for someone who sees only one. */
  branches: Branch[];
  branchId: string;
  onBranchChange: (id: string) => void;
}

const DayField: React.FC<{ label: string; value: string; onChange: (value: string) => void }> = ({ label, value, onChange }) => (
  <label className="text-sm text-ink-secondary">
    {label}
    <input
      type="date"
      defaultValue={value}
      // while a year is being typed the field reports years like 0002
      onChange={(e) => (!e.target.value || e.target.value >= '2000') && onChange(e.target.value)}
      className="mt-1 block rounded-md border border-line bg-white px-3 py-2 text-sm text-ink-primary"
    />
  </label>
);

const StockLog: React.FC<StockLogProps> = ({ log, branches, branchId, onBranchChange }) => {
  const [cleared, setCleared] = useState(0);
  const { page } = log;
  const headers = ['Product', ...(branches.length ? ['Branch'] : []), 'Action', 'Change', 'Stock', 'Performed By', 'Timestamp'];
  const hasDates = Boolean(log.dateFrom || log.dateTo);
  const empty = hasDates ? 'No stock changes in these days' : LOG_TYPES.find((t) => t.value === log.type)!.empty;

  return (
    <div className="bg-white rounded-lg border border-line p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink-primary">Audit Log</h2>
        <div role="group" aria-label="Show" className="inline-flex items-center gap-1 rounded-lg border border-line p-1">
          {LOG_TYPES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={log.type === value}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                log.type === value ? 'bg-brand text-white' : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
              }`}
              onClick={() => log.setType(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          {branches.length > 1 && (
            <div className="w-56">
              <span className="mb-1 block text-sm text-ink-secondary">Branch</span>
              <Select
                value={branchId}
                onChange={onBranchChange}
                options={[{ value: '', label: 'All branches' }, ...branches.map((b) => ({ value: b.id, label: b.name }))]}
                title="Filter by branch"
              />
            </div>
          )}
          <DayField key={`from-${cleared}`} label="From" value={log.dateFrom} onChange={log.setDateFrom} />
          <DayField key={`to-${cleared}`} label="To" value={log.dateTo} onChange={log.setDateTo} />
          {hasDates && (
            <button
              type="button"
              className="rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-canvas"
              onClick={() => { log.setDateFrom(''); log.setDateTo(''); setCleared((n) => n + 1); }}
            >
              Clear dates
            </button>
          )}
        </div>
        <LoadingButton type="button" loading={log.exporting} loadingLabel="Preparing…" onClick={() => void log.download()} className="text-sm">
          Download CSV
        </LoadingButton>
      </div>
      {log.dateError && <p role="alert" className="mb-3 text-sm text-error">{log.dateError}</p>}
      <ViewportTable onFitHeightChange={log.setTableHeight} onRowHeightChange={log.setRowHeight}>
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          {page.loading ? (
            <SkeletonTable headers={headers} rows={log.pageSize} />
          ) : page.items.length === 0 ? (
            <TableEmptyState message={empty} />
          ) : (
            <table className="w-full text-base">
              <thead>
                <tr className="bg-canvas border-b border-line">
                  {headers.map((h) => (
                    <th key={h} className="py-3 pr-4 text-left font-semibold text-ink-muted first:pl-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((row) => (
                  <tr key={row.id} className="border-b border-line last:border-0 hover:bg-canvas transition-colors">
                    <td className="py-2.5 pl-4 pr-4">
                      <p className="font-medium text-ink-primary">{row.productName}</p>
                      <p className="text-xs text-ink-muted">{[row.variantLabel, row.variantSku].filter(Boolean).join(' · ')}</p>
                    </td>
                    {branches.length > 0 && <td className="py-2.5 pr-4">{row.branchName}</td>}
                    <td className="py-2.5 pr-4">
                      <p>{row.action}</p>
                      {row.reasonLabel && <p className="text-xs text-ink-muted">{row.reasonLabel}</p>}
                      {row.batches.map((b) => <p key={b} className="text-xs text-ink-muted">{b}</p>)}
                      {row.notes?.includes('EXPIRED:') && <p className="text-xs font-medium text-error">Taken from expired stock</p>}
                    </td>
                    <td className={`py-2.5 pr-4 font-medium tabular-nums ${row.quantityChange < 0 ? 'text-error' : 'text-ink-primary'}`}>
                      {row.quantityChange > 0 ? `+${row.quantityChange}` : String(row.quantityChange).replace('-', '−')}
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap tabular-nums text-ink-secondary">{row.quantityBefore} → {row.quantityAfter}</td>
                    <td className="py-2.5 pr-4 text-ink-secondary">{row.performedByName || '—'}</td>
                    <td className="py-2.5 pr-4">{new Date(row.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {page.totalCount > 0 && (
          <Pagination
            page={page.page}
            totalPages={page.totalPages}
            onPageChange={page.goToPage}
            totalCount={page.totalCount}
            pageStart={page.pageStart}
            pageEnd={page.pageEnd}
          />
        )}
      </ViewportTable>
    </div>
  );
};

export default StockLog;
