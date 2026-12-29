import { useState } from 'react';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import { PRODUCT_PAGE_SIZE, fetchProductsPage, productListKey } from '../models/productsApi';
import type { ProductFilters } from '../models/productTypes';

/** One row per product; its SKUs are inside. A branch manager sees the products of their own branch. */
export const useProductList = (branchId: string | null) => {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<ProductFilters['status']>('all');
  const text = useDebounced(search.trim());

  const filters: ProductFilters = { search: text, categoryId, status };
  const page = useServerPagination(
    (n) => fetchProductsPage(n, branchId, PRODUCT_PAGE_SIZE, filters),
    PRODUCT_PAGE_SIZE,
    {
      fetchSize: PRODUCT_PAGE_SIZE,
      deps: [text, categoryId, status, branchId],
      queryKey: productListKey(branchId, filters),
      refetchInterval: 90_000,
      showPendingPage: true,
    },
  );

  return {
    search, setSearch, categoryId, setCategoryId, status, setStatus, page,
    filtered: Boolean(text || categoryId || status !== 'all'),
  };
};
