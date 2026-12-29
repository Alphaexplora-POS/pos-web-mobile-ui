import type { VariantBranchStock } from '../models/inventoryTypes';
import { countLevels, listBranches } from '../models/branchStock';
import { StockPill, stockClass } from './stockLevel';

export interface BranchFilter {
  search: string;
  needsStockOnly: boolean;
}

interface BranchStockListProps {
  /** "M / Blue", for screen readers. */
  variantLabel: string;
  stocks: VariantBranchStock[];
  filter: BranchFilter;
  onFilter: (filter: BranchFilter) => void;
  onAdjust: (branchId: string) => void;
}

/** One variant's stock in every branch, the lowest first. As wide as the visible part of the table (100cqw), also when the table scrolls sideways. */
export default function BranchStockList({ variantLabel, stocks, filter, onFilter, onAdjust }: BranchStockListProps) {
  const rows = listBranches(stocks, filter.search, filter.needsStockOnly);
  const { out, low } = countLevels(stocks);

  const filterBtn = (needsStockOnly: boolean, label: string) => (
    <button
      type="button"
      aria-pressed={filter.needsStockOnly === needsStockOnly}
      onClick={() => onFilter({ ...filter, needsStockOnly })}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        filter.needsStockOnly === needsStockOnly ? 'bg-brand text-white' : 'text-ink-secondary hover:bg-surface-hover'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section aria-label={`Branches with ${variantLabel}`} className="sticky left-0 w-[min(100cqw,45rem)] sm:px-10">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={filter.search}
          onChange={(e) => onFilter({ ...filter, search: e.target.value })}
          placeholder="Find a branch"
          aria-label="Find a branch"
          className="w-full rounded-md border border-line bg-white sm:w-52 px-3 py-1.5 text-sm"
        />
        <div className="inline-flex gap-1 rounded-lg border border-line bg-white p-1">
          {filterBtn(false, `All (${stocks.length})`)}
          {filterBtn(true, `Low and out (${out + low})`)}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="py-3 text-sm text-ink-muted">{filter.search.trim() ? 'No branch matches.' : 'No branch is low or out of stock.'}</p>
      ) : (
        <ul className="max-h-96 divide-y divide-line overflow-y-auto rounded-md border border-line bg-white">
          {rows.map((s) => (
            <li key={s.branchId} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 text-ink-primary [overflow-wrap:anywhere]">
                {s.branchName}
                {s.reorderPoint > 0 && <span className="block text-xs text-ink-muted">Reorder at {s.reorderPoint}</span>}
                <span className="mt-0.5 block sm:hidden"><StockPill quantity={s.quantity} reorderPoint={s.reorderPoint} /></span>
              </span>
              <span className={`w-14 text-right tabular-nums ${stockClass(s.quantity, s.reorderPoint)}`}>{s.quantity}</span>
              <span className="hidden w-24 sm:block"><StockPill quantity={s.quantity} reorderPoint={s.reorderPoint} /></span>
              <button
                type="button"
                aria-label={`Adjust ${variantLabel} in ${s.branchName}`}
                className="rounded-md border border-line px-3 py-1 text-sm text-ink-secondary transition-colors hover:bg-canvas"
                onClick={() => onAdjust(s.branchId)}
              >
                Adjust
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
