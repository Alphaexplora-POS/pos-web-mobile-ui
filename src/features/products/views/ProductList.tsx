import ErrorState from '../../../shared/components/ErrorState';
import Pagination from '../../../shared/components/Pagination';
import Select from '../../../shared/components/Select';
import { ProductCardSkeletons, SkeletonTable } from '../../../shared/components/Skeletons';
import TableEmptyState from '../../../shared/components/TableEmptyState';
import type { ViewMode } from '../../../shared/components/ViewModeToggle';
import { useChangedKeys } from '../../../shared/hooks/useChangedKeys';
import type { Category, Product, ProductFilters } from '../models/productTypes';
import type { useProductList } from '../viewModels/useProductList';
import ProductCard from './ProductCard';
import ProductTable from './ProductTable';

interface ProductListProps {
  list: ReturnType<typeof useProductList>;
  viewMode: ViewMode;
  categories: Category[];
  categoryName: (product: Product) => string;
  isOwner: boolean;
  onOpen: (product: Product) => void;
}

const STATUSES: { value: ProductFilters['status']; label: string }[] = [
  { value: 'all', label: 'Active and inactive' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const ProductList: React.FC<ProductListProps> = ({ list, viewMode, categories, categoryName, isOwner, onOpen }) => {
  const { page } = list;
  const flashIds = useChangedKeys(page.items, (p) => p.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search products"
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
        <Select className="w-full sm:w-44" title="Filter by status" value={list.status} onChange={list.setStatus} options={STATUSES} />
      </div>

      {page.error ? (
        <ErrorState message={page.error} onRetry={page.refetch} />
      ) : page.loading || page.pageLoading ? (
        viewMode === 'table' ? (
          <SkeletonTable headers={['Product', 'Category', 'Base Price', 'Variants', 'Status']} rows={6} />
        ) : (
          <ProductCardSkeletons />
        )
      ) : page.items.length === 0 ? (
        <TableEmptyState message={list.filtered ? 'No product matches these filters' : isOwner ? 'No products yet. Add one to get started.' : 'No products yet.'} />
      ) : viewMode === 'table' ? (
        <ProductTable products={page.items} categoryName={categoryName} flashIds={flashIds} onOpen={onOpen} />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-4">
          {page.items.map((product) => (
            <li key={product.id} className={`min-w-0 rounded-lg ${flashIds.has(product.id) ? 'animate-flash' : ''}`}>
              <ProductCard product={product} categoryName={categoryName(product)} onOpen={() => onOpen(product)} />
            </li>
          ))}
        </ul>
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

export default ProductList;
