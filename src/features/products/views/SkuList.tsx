import ErrorState from '../../../shared/components/ErrorState';
import Pagination from '../../../shared/components/Pagination';
import Select from '../../../shared/components/Select';
import { SkeletonTable } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import { useChangedKeys } from '../../../shared/hooks/useChangedKeys';
import type { Branch } from '../../../shared/models/branchTypes';
import { formatCurrency } from '../../../shared/utils/formatCurrency';
import type { Category, SkuFilters, SkuRow } from '../models/productTypes';
import type { useSkuList } from '../viewModels/useSkuList';
import VariantThumb from './VariantThumb';

interface SkuListProps {
  list: ReturnType<typeof useSkuList>;
  categories: Category[];
  /** The branches to pick from; empty for someone who sees only one. */
  branches: Branch[];
  isOwner: boolean;
  onOpen: (row: SkuRow, key: string) => void;
}

const STATUSES: { value: SkuFilters['status']; label: string }[] = [
  { value: 'all', label: 'Active and inactive' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const keyOf = (row: SkuRow) => row.id ?? row.productId;

const statusOf = (row: SkuRow) =>
  row.isActive && row.productIsActive ? 'Active' : row.isActive ? 'Product inactive' : 'Inactive';

const SkuList: React.FC<SkuListProps> = ({ list, categories, branches, isOwner, onOpen }) => {
  const { page } = list;
  const flashIds = useChangedKeys(page.items, keyOf);
  const headers = ['Product', 'Size / color', 'SKU', 'Price', ...(isOwner ? ['Cost'] : []), 'Stock', 'Status'];
  const numeric = new Set(['Price', 'Cost', 'Stock']);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search SKUs"
          placeholder="Search product, SKU or barcode"
          value={list.search}
          onChange={(e) => list.setSearch(e.target.value)}
          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm sm:w-72"
        />
        <Select
          className="w-full sm:w-52"
          title="Filter by category"
          value={list.categoryId}
          onChange={list.setCategoryId}
          options={[{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
        />
        <Select className="w-full sm:w-48" title="Filter by status" value={list.status} onChange={list.setStatus} options={STATUSES} />
        {branches.length > 1 && (
          <Select
            className="w-full sm:w-56"
            title="Stock of which branch"
            value={list.branchId}
            onChange={list.setBranchId}
            options={[{ value: '', label: 'Stock of all branches' }, ...branches.map((b) => ({ value: b.id, label: `Stock of ${b.name}` }))]}
          />
        )}
      </div>

      {page.error ? (
        <ErrorState message={page.error} onRetry={page.refetch} />
      ) : page.loading || page.pageLoading ? (
        <SkeletonTable headers={headers} rows={6} />
      ) : page.items.length === 0 ? (
        <TableEmptyState message={list.filtered ? 'No SKU matches these filters' : isOwner ? 'No products yet. Add one to get started.' : 'No products yet.'} />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full text-base">
            <thead>
              <tr className="border-b border-line bg-canvas">
                {headers.map((h) => (
                  <th key={h} className={`whitespace-nowrap px-3 py-3 font-semibold text-ink-muted first:pl-4 last:pr-4 ${numeric.has(h) ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.items.map((row) => (
                <tr
                  key={keyOf(row)}
                  className={`cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-canvas ${flashIds.has(keyOf(row)) ? 'animate-flash' : ''}`}
                  onClick={() => onOpen(row, keyOf(row))}
                >
                  <td className="min-w-[11rem] py-3 pl-4 pr-3">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      data-row-key={keyOf(row)}
                      className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      onClick={(e) => { e.stopPropagation(); onOpen(row, keyOf(row)); }}
                    >
                      <VariantThumb url={row.imageUrl} />
                      <span>
                        <span className="block font-medium text-ink-primary [overflow-wrap:anywhere]">{row.productName}</span>
                        <span className="block text-xs text-ink-muted">{row.categoryName ?? 'No category'}</span>
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-3 text-ink-secondary">{[row.size, row.color].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="px-3 py-3 text-ink-secondary">
                    {row.sku ?? <span className="text-warning">No SKU yet</span>}
                    {row.barcode && <span className="block text-xs text-ink-muted">Barcode {row.barcode}</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{formatCurrency(row.price)}</td>
                  {isOwner && <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{row.costPrice == null ? '—' : formatCurrency(row.costPrice)}</td>}
                  <td className={`px-3 py-3 text-right tabular-nums ${row.id && row.stock <= 0 ? 'font-medium text-error' : ''}`}>{row.id ? row.stock : '—'}</td>
                  <td className="py-3 pl-3 pr-4">
                    <span className={`whitespace-nowrap rounded px-3 py-1 text-sm ${statusOf(row) === 'Active' ? 'bg-success-light text-success' : 'bg-surface-hover text-ink-muted'}`}>
                      {statusOf(row)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {page.totalCount > 0 && !page.error && (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <Pagination
            page={page.page}
            totalPages={page.totalPages}
            onPageChange={page.goToPage}
            totalCount={page.totalCount}
            pageStart={page.pageStart}
            pageEnd={page.pageEnd}
            loading={page.pageLoading}
          />
        </div>
      )}
    </div>
  );
};

export default SkuList;
