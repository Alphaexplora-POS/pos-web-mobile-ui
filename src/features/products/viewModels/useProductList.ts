import { useState } from 'react';
import { useDebounced } from '../../../shared/hooks/useDebounced';
import { useServerPagination } from '../../../shared/hooks/useServerPagination';
import { PRODUCTS_KEY, fetchProductsPage } from '../models/productsApi';
import type { ProductFilters } from '../models/productTypes';

const PAGE_SIZE = 20;

/** One row per product; its SKUs are inside. A branch manager sees the products of their own branch. */
export const useProductList = (branchId: string | null) => {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<ProductFilters['status']>('all');
  const text = useDebounced(search.trim());

  const page = useServerPagination(
    (n) => fetchProductsPage(n, branchId, PAGE_SIZE, { search: text, categoryId, status }),
    PAGE_SIZE,
    {
      fetchSize: PAGE_SIZE,
      deps: [text, categoryId, status, branchId],
      queryKey: [PRODUCTS_KEY, branchId ?? '', text, categoryId, status],
      refetchInterval: 90_000,
      showPendingPage: true,
    },
  );

  return {
    search, setSearch, categoryId, setCategoryId, status, setStatus, page,
    filtered: Boolean(text || categoryId || status !== 'all'),
  };
};
